<?php
require_once __DIR__ . '/auth.php';
require_auth();

$data = load_portfolio_data();
$tab = $_GET['tab'] ?? 'overview';
$flash = '';
$error = '';

function handle_multi_image_upload(string $fieldName, ?string &$errOut = null): array {
    if (empty($_FILES[$fieldName]['name']) || !is_array($_FILES[$fieldName]['name'])) {
        return [];
    }
    $allowed = ['jpg', 'jpeg', 'png', 'webp'];
    $uploadDir = dirname(__DIR__) . '/images/uploads';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }
    $paths = [];
    foreach ($_FILES[$fieldName]['name'] as $i => $origName) {
        if (empty($origName)) continue;
        $errCode = $_FILES[$fieldName]['error'][$i] ?? UPLOAD_ERR_NO_FILE;
        if ($errCode !== UPLOAD_ERR_OK) {
            $errOut = ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE)
                ? 'One or more images exceed PHP upload limit (' . ini_get('upload_max_filesize') . ').'
                : 'Upload failed (error code ' . $errCode . ').';
            continue;
        }
        $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
        if (!in_array($ext, $allowed, true)) continue;
        $filename = time() . '_' . $i . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', basename($origName));
        $dest = $uploadDir . '/' . $filename;
        if (move_uploaded_file($_FILES[$fieldName]['tmp_name'][$i], $dest)) {
            $paths[] = 'images/uploads/' . $filename;
        }
    }
    return $paths;
}

function handle_image_upload(string $fieldName, ?string &$errOut = null): ?string {
    if (empty($_FILES[$fieldName]['name'])) {
        return null;
    }
    $errCode = $_FILES[$fieldName]['error'] ?? UPLOAD_ERR_NO_FILE;
    if ($errCode !== UPLOAD_ERR_OK) {
        if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
            $errOut = 'File is too large for PHP upload limit (' . ini_get('upload_max_filesize') . ').';
        } else {
            $errOut = 'Upload failed (error code ' . $errCode . ').';
        }
        return null;
    }
    $allowed = ['jpg', 'jpeg', 'png', 'webp'];
    $ext = strtolower(pathinfo($_FILES[$fieldName]['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, $allowed, true)) {
        $errOut = 'Unsupported file type. Use JPG, PNG, or WebP.';
        return null;
    }
    $uploadDir = dirname(__DIR__) . '/images/uploads';
    if (!is_dir($uploadDir) && !mkdir($uploadDir, 0777, true)) {
        $errOut = 'Could not create images/uploads folder.';
        return null;
    }
    $filename = time() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', basename($_FILES[$fieldName]['name']));
    $dest = $uploadDir . '/' . $filename;
    if (move_uploaded_file($_FILES[$fieldName]['tmp_name'], $dest)) {
        return 'images/uploads/' . $filename;
    }
    $errOut = 'Failed to move uploaded file.';
    return null;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        $error = 'Invalid session token. Please try again.';
    } else {
        $action = $_POST['action'] ?? '';

        if ($action === 'save_profile') {
            $uploaded = handle_image_upload('portrait_file');
            $data['profile']['name'] = trim($_POST['name'] ?? '');
            $data['profile']['role'] = trim($_POST['role'] ?? '');
            $data['profile']['status'] = trim($_POST['status'] ?? '');
            $data['profile']['headline'] = trim($_POST['headline'] ?? '');
            $data['profile']['heroBio'] = trim($_POST['heroBio'] ?? '');
            $data['profile']['about1'] = trim($_POST['about1'] ?? '');
            $data['profile']['about2'] = trim($_POST['about2'] ?? '');
            $data['profile']['email'] = trim($_POST['email'] ?? '');
            $data['profile']['portrait'] = $uploaded ?: trim($_POST['portrait'] ?? $data['profile']['portrait']);
            $data['profile']['capabilities'] = array_values(array_filter(array_map('trim', explode("\n", $_POST['capabilities'] ?? ''))));
            $data['profile']['tools'] = array_values(array_filter(array_map('trim', explode("\n", $_POST['tools'] ?? ''))));
            save_portfolio_data($data);
            $flash = 'Profile & skills updated.';
            $tab = 'profile';
        }

        if ($action === 'save_hero_photos') {
            $existing = $data['heroPhotos'] ?? ['', '', '', ''];
            $updated = [];
            $uploadErr = null;
            for ($i = 0; $i < 4; $i++) {
                $up = handle_image_upload("hero_photo_file_{$i}", $uploadErr);
                $path = trim($_POST["hero_photo_path_{$i}"] ?? ($existing[$i] ?? ''));
                $updated[] = $up ?: $path;
            }
            $data['heroPhotos'] = $updated;
            $cutoutUp = handle_image_upload('hero_cutout_file', $uploadErr);
            $cutoutPath = trim($_POST['hero_cutout_path'] ?? ($data['heroCutout'] ?? ''));
            $data['heroCutout'] = $cutoutUp ?: $cutoutPath;
            save_portfolio_data($data);
            if ($uploadErr) {
                $error = $uploadErr;
            } else {
                $flash = 'Landing page photos updated.';
            }
            $tab = 'profile';
        }

        if ($action === 'add_project') {
            $uploaded = handle_image_upload('project_image_file');
            $cat = $_POST['category'] ?? 'blender';
            $catLabels = [
                'blender' => '3D / Blender',
                'animation' => 'Animation',
                'photography' => 'Photography',
                'graphic' => 'Graphic Design'
            ];
            $nextNum = count($data['projects'] ?? []) + 1;
            $galleryLines = array_values(array_filter(array_map('trim', explode("\n", $_POST['gallery'] ?? ''))));
            $data['projects'][] = [
                'id' => time(),
                'index' => str_pad((string)$nextNum, 2, '0', STR_PAD_LEFT),
                'title' => trim($_POST['title'] ?? 'Untitled Project'),
                'category' => $cat,
                'categoryLabel' => $catLabels[$cat] ?? 'Design',
                'image' => $uploaded ?: trim($_POST['image'] ?? ''),
                'description' => trim($_POST['description'] ?? ''),
                'details' => trim($_POST['details'] ?? ''),
                'year' => trim($_POST['year'] ?? ''),
                'tags' => array_values(array_filter(array_map('trim', explode(',', $_POST['tags'] ?? '')))),
                'link' => trim($_POST['link'] ?? ''),
                'video' => trim($_POST['video'] ?? ''),
                'credits' => trim($_POST['credits'] ?? ''),
                'glb' => trim($_POST['glb'] ?? ''),
                'gallery' => $galleryLines
            ];
            save_portfolio_data($data);
            $flash = 'Project added.';
            $tab = 'projects';
        }

        if ($action === 'update_project') {
            $editId = (int)($_POST['id'] ?? 0);
            $uploaded = handle_image_upload('project_image_file');
            $cat = $_POST['category'] ?? 'blender';
            $catLabels = [
                'blender' => '3D / Blender',
                'animation' => 'Animation',
                'photography' => 'Photography',
                'graphic' => 'Graphic Design'
            ];
            $galleryLines = array_values(array_filter(array_map('trim', explode("\n", $_POST['gallery'] ?? ''))));
            foreach ($data['projects'] as &$p) {
                if ((int)$p['id'] === $editId) {
                    $p['title'] = trim($_POST['title'] ?? $p['title']);
                    $p['category'] = $cat;
                    $p['categoryLabel'] = $catLabels[$cat] ?? 'Design';
                    $p['image'] = $uploaded ?: trim($_POST['image'] ?? $p['image']);
                    $p['description'] = trim($_POST['description'] ?? '');
                    $p['details'] = trim($_POST['details'] ?? '');
                    $p['year'] = trim($_POST['year'] ?? '');
                    $p['tags'] = array_values(array_filter(array_map('trim', explode(',', $_POST['tags'] ?? ''))));
                    $p['link'] = trim($_POST['link'] ?? '');
                    $p['video'] = trim($_POST['video'] ?? '');
                    $p['credits'] = trim($_POST['credits'] ?? '');
                    $p['glb'] = trim($_POST['glb'] ?? '');
                    $p['gallery'] = $galleryLines;
                    break;
                }
            }
            unset($p);
            save_portfolio_data($data);
            $flash = 'Project updated.';
            $tab = 'projects';
        }

        if ($action === 'delete_project') {
            $delId = (int)($_POST['id'] ?? 0);
            $data['projects'] = array_values(array_filter($data['projects'] ?? [], fn($p) => (int)$p['id'] !== $delId));
            foreach ($data['projects'] as $i => &$p) {
                $p['index'] = str_pad((string)($i + 1), 2, '0', STR_PAD_LEFT);
            }
            save_portfolio_data($data);
            $flash = 'Project removed.';
            $tab = 'projects';
        }

        if ($action === 'add_service') {
            $nextNum = count($data['services'] ?? []) + 1;
            $data['services'][] = [
                'index' => str_pad((string)$nextNum, 2, '0', STR_PAD_LEFT),
                'title' => trim($_POST['title'] ?? ''),
                'description' => trim($_POST['description'] ?? ''),
                'deliverables' => array_values(array_filter(array_map('trim', explode(',', $_POST['deliverables'] ?? ''))))
            ];
            save_portfolio_data($data);
            $flash = 'Service added.';
            $tab = 'services';
        }

        if ($action === 'delete_service') {
            $idx = (int)($_POST['idx'] ?? -1);
            if (isset($data['services'][$idx])) {
                array_splice($data['services'], $idx, 1);
                foreach ($data['services'] as $i => &$s) {
                    $s['index'] = str_pad((string)($i + 1), 2, '0', STR_PAD_LEFT);
                }
                save_portfolio_data($data);
                $flash = 'Service removed.';
            }
            $tab = 'services';
        }

        if ($action === 'add_experience') {
            $existingPaths = array_values(array_filter(array_map('trim', explode("\n", $_POST['images_paths'] ?? ''))));
            $uploadedPaths = handle_multi_image_upload('exp_images', $uploadErr);
            array_unshift($data['experience'], [
                'period' => trim($_POST['period'] ?? ''),
                'role' => trim($_POST['role'] ?? ''),
                'org' => trim($_POST['org'] ?? ''),
                'summary' => trim($_POST['summary'] ?? ''),
                'images' => array_values(array_merge($existingPaths, $uploadedPaths))
            ]);
            save_portfolio_data($data);
            if (!empty($uploadErr)) $error = $uploadErr;
            else $flash = 'Experience added.';
            $tab = 'experience';
        }

        if ($action === 'update_experience') {
            $idx = (int)($_POST['idx'] ?? -1);
            if (isset($data['experience'][$idx])) {
                $existingPaths = array_values(array_filter(array_map('trim', explode("\n", $_POST['images_paths'] ?? ''))));
                $uploadedPaths = handle_multi_image_upload('exp_images', $uploadErr);
                $data['experience'][$idx] = [
                    'period' => trim($_POST['period'] ?? ''),
                    'role' => trim($_POST['role'] ?? ''),
                    'org' => trim($_POST['org'] ?? ''),
                    'summary' => trim($_POST['summary'] ?? ''),
                    'images' => array_values(array_merge($existingPaths, $uploadedPaths))
                ];
                save_portfolio_data($data);
                if (!empty($uploadErr)) $error = $uploadErr;
                else $flash = 'Experience updated.';
            }
            $tab = 'experience';
        }

        if ($action === 'delete_experience') {
            $idx = (int)($_POST['idx'] ?? -1);
            if (isset($data['experience'][$idx])) {
                array_splice($data['experience'], $idx, 1);
                save_portfolio_data($data);
                $flash = 'Experience removed.';
            }
            $tab = 'experience';
        }

        if ($action === 'add_education') {
            array_unshift($data['education'], [
                'period' => trim($_POST['period'] ?? ''),
                'degree' => trim($_POST['degree'] ?? ''),
                'school' => trim($_POST['school'] ?? ''),
                'summary' => trim($_POST['summary'] ?? '')
            ]);
            save_portfolio_data($data);
            $flash = 'Education added.';
            $tab = 'experience';
        }

        if ($action === 'update_education') {
            $idx = (int)($_POST['idx'] ?? -1);
            if (isset($data['education'][$idx])) {
                $data['education'][$idx] = [
                    'period' => trim($_POST['period'] ?? ''),
                    'degree' => trim($_POST['degree'] ?? ''),
                    'school' => trim($_POST['school'] ?? ''),
                    'summary' => trim($_POST['summary'] ?? '')
                ];
                save_portfolio_data($data);
                $flash = 'Education updated.';
            }
            $tab = 'experience';
        }

        if ($action === 'delete_education') {
            $idx = (int)($_POST['idx'] ?? -1);
            if (isset($data['education'][$idx])) {
                array_splice($data['education'], $idx, 1);
                save_portfolio_data($data);
                $flash = 'Education removed.';
            }
            $tab = 'experience';
        }

        if ($action === 'add_certification') {
            $up = handle_image_upload('cert_image_file', $uploadErr);
            array_unshift($data['certifications'], [
                'year' => trim($_POST['year'] ?? ''),
                'title' => trim($_POST['title'] ?? ''),
                'issuer' => trim($_POST['issuer'] ?? ''),
                'link' => trim($_POST['link'] ?? ''),
                'image' => $up ?: trim($_POST['image'] ?? '')
            ]);
            save_portfolio_data($data);
            if (!empty($uploadErr)) $error = $uploadErr;
            else $flash = 'Certification added.';
            $tab = 'credentials';
        }

        if ($action === 'update_certification') {
            $idx = (int)($_POST['idx'] ?? -1);
            if (isset($data['certifications'][$idx])) {
                $up = handle_image_upload('cert_image_file', $uploadErr);
                $data['certifications'][$idx] = [
                    'year' => trim($_POST['year'] ?? ''),
                    'title' => trim($_POST['title'] ?? ''),
                    'issuer' => trim($_POST['issuer'] ?? ''),
                    'link' => trim($_POST['link'] ?? ''),
                    'image' => $up ?: trim($_POST['image'] ?? ($data['certifications'][$idx]['image'] ?? ''))
                ];
                save_portfolio_data($data);
                if (!empty($uploadErr)) $error = $uploadErr;
                else $flash = 'Certification updated.';
            }
            $tab = 'credentials';
        }

        if ($action === 'delete_certification') {
            $idx = (int)($_POST['idx'] ?? -1);
            if (isset($data['certifications'][$idx])) {
                array_splice($data['certifications'], $idx, 1);
                save_portfolio_data($data);
                $flash = 'Certification removed.';
            }
            $tab = 'credentials';
        }

        if ($action === 'add_achievement') {
            $up = handle_image_upload('ach_image_file', $uploadErr);
            array_unshift($data['achievements'], [
                'year' => trim($_POST['year'] ?? ''),
                'title' => trim($_POST['title'] ?? ''),
                'context' => trim($_POST['context'] ?? ''),
                'summary' => trim($_POST['summary'] ?? ''),
                'image' => $up ?: trim($_POST['image'] ?? '')
            ]);
            save_portfolio_data($data);
            if (!empty($uploadErr)) $error = $uploadErr;
            else $flash = 'Achievement added.';
            $tab = 'credentials';
        }

        if ($action === 'update_achievement') {
            $idx = (int)($_POST['idx'] ?? -1);
            if (isset($data['achievements'][$idx])) {
                $up = handle_image_upload('ach_image_file', $uploadErr);
                $data['achievements'][$idx] = [
                    'year' => trim($_POST['year'] ?? ''),
                    'title' => trim($_POST['title'] ?? ''),
                    'context' => trim($_POST['context'] ?? ''),
                    'summary' => trim($_POST['summary'] ?? ''),
                    'image' => $up ?: trim($_POST['image'] ?? ($data['achievements'][$idx]['image'] ?? ''))
                ];
                save_portfolio_data($data);
                if (!empty($uploadErr)) $error = $uploadErr;
                else $flash = 'Achievement updated.';
            }
            $tab = 'credentials';
        }

        if ($action === 'delete_achievement') {
            $idx = (int)($_POST['idx'] ?? -1);
            if (isset($data['achievements'][$idx])) {
                array_splice($data['achievements'], $idx, 1);
                save_portfolio_data($data);
                $flash = 'Achievement removed.';
            }
            $tab = 'credentials';
        }

        if ($action === 'add_archive') {
            $cat = $_POST['category'] ?? 'blender';
            if (!isset($data['additionalWorks'][$cat])) $data['additionalWorks'][$cat] = [];
            $up = handle_image_upload('archive_image_file', $uploadErr);
            $nextSlot = str_pad((string)(count($data['additionalWorks'][$cat]) + 1), 2, '0', STR_PAD_LEFT);
            $data['additionalWorks'][$cat][] = [
                'slot' => $nextSlot,
                'title' => trim($_POST['title'] ?? ''),
                'category' => trim($_POST['sub_category'] ?? ''),
                'engine' => trim($_POST['engine'] ?? ''),
                'description' => trim($_POST['description'] ?? ''),
                'image' => $up ?: trim($_POST['image'] ?? '')
            ];
            save_portfolio_data($data);
            if (!empty($uploadErr)) $error = $uploadErr;
            else $flash = 'Archive item added.';
            $tab = 'archive';
        }

        if ($action === 'delete_archive') {
            $cat = $_POST['category'] ?? 'blender';
            $idx = (int)($_POST['idx'] ?? -1);
            if (isset($data['additionalWorks'][$cat][$idx])) {
                array_splice($data['additionalWorks'][$cat], $idx, 1);
                foreach ($data['additionalWorks'][$cat] as $i => &$it) {
                    $it['slot'] = str_pad((string)($i + 1), 2, '0', STR_PAD_LEFT);
                }
                save_portfolio_data($data);
                $flash = 'Archive item removed.';
            }
            $tab = 'archive';
        }

        if ($action === 'change_password') {
            $current = (string)($_POST['current_password'] ?? '');
            $next = (string)($_POST['new_password'] ?? '');
            $cfg = get_admin_config();
            if (!password_verify($current, $cfg['password_hash'] ?? '')) {
                $error = 'Current password is incorrect.';
            } elseif (strlen($next) < 6) {
                $error = 'New password must be at least 6 characters.';
            } else {
                $cfg['password_hash'] = password_hash($next, PASSWORD_DEFAULT);
                save_admin_config($cfg);
                $flash = 'Admin password updated.';
            }
            $tab = 'security';
        }
    }
}

$profile = $data['profile'] ?? [];
$projects = $data['projects'] ?? [];
$services = $data['services'] ?? [];
$experience = $data['experience'] ?? [];
$education = $data['education'] ?? [];
$certifications = $data['certifications'] ?? [];
$achievements = $data['achievements'] ?? [];

$navItems = [
    'overview' => ['label' => 'Dashboard', 'icon' => '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'],
    'profile' => ['label' => 'Profile & Skills', 'icon' => '<circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/>'],
    'projects' => ['label' => 'Projects', 'icon' => '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'],
    'archive' => ['label' => 'Additional Works', 'icon' => '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16M16 4v16"/>'],
    'experience' => ['label' => 'Experience & Edu', 'icon' => '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'],
    'credentials' => ['label' => 'Certs & Awards', 'icon' => '<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 21l5-2.5L17 21l-1.5-7.5"/>'],
    'security' => ['label' => 'Security', 'icon' => '<path d="M12 3l7 4v5c0 5-3.5 8.5-7 9.5-3.5-1-7-4.5-7-9.5V7l7-4z"/>']
];
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Portfolio Studio — Dashboard</title>
    <script>
        (function () {
            try {
                if (localStorage.getItem('portfolio-theme') === 'dark') {
                    document.documentElement.classList.add('dark');
                }
            } catch (e) {}
        })();
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="icon" type="image/png" href="../images/optimized/My_Logo.png">
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    fontFamily: { sans: ['"Plus Jakarta Sans"', 'sans-serif'] },
                    colors: {
                        surface: 'var(--surface)',
                        'surface-card': 'var(--surface-card)',
                        'surface-low': 'var(--surface-low)',
                        'surface-mid': 'var(--surface-mid)',
                        'on-surface': 'var(--on-surface)',
                        'on-surface-variant': 'var(--on-surface-variant)',
                        accent: '#FF7A00',
                        'accent-text': 'var(--accent-text)',
                    },
                    borderRadius: { DEFAULT: '12px', lg: '24px', xl: '32px' }
                }
            }
        }
    </script>
    <style>
        :root {
            --surface: #F7F7F8;
            --surface-card: #FFFFFF;
            --surface-low: #F1F1F4;
            --surface-mid: #E9E9ED;
            --on-surface: #0A0A0C;
            --on-surface-variant: #4A4A52;
            --accent-text: #B84A00;
            --ease: cubic-bezier(0.22, 1, 0.36, 1);
        }
        html.dark {
            --surface: #0A0A0C;
            --surface-card: #121215;
            --surface-low: #18181B;
            --surface-mid: #222226;
            --on-surface: #FFFFFF;
            --on-surface-variant: #A1A1AA;
            --accent-text: #FF8D40;
        }
        body {
            background-color: var(--surface);
            color: var(--on-surface);
            font-family: 'Plus Jakarta Sans', sans-serif;
        }
        .btn-tactile {
            transition: transform 200ms var(--ease), background-color 200ms var(--ease), color 200ms var(--ease);
        }
        .btn-tactile:hover { transform: translateY(-2px); }
        .btn-tactile:active { transform: scale(0.97); }
        .admin-shell { display: flex; min-height: 100vh; }
        .side-rail {
            width: 248px;
            flex: none;
            padding: 14px;
            background: var(--surface-card);
            overflow: hidden;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            position: sticky;
            top: 0;
            height: 100vh;
            will-change: width;
        }
        .side-top { position: relative; display: flex; align-items: center; height: 44px; padding: 0 4px; margin-bottom: 12px; }
        .side-logo { width: 34px; height: 34px; border-radius: 9999px; flex: none; background: var(--surface-low); display: flex; align-items: center; justify-content: center; padding: 5px; }
        .side-col-btn {
            position: absolute; right: 0; top: 4px; width: 36px; height: 36px; border: 0;
            border-radius: 12px; background: var(--surface-low); color: var(--on-surface);
            cursor: pointer; display: grid; place-items: center;
        }
        .side-col-btn:hover { background: var(--surface-mid); }
        .side-col-btn svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; will-change: transform; }
        .side-list { position: relative; display: flex; flex-direction: column; gap: 4px; }
        .side-hl { position: absolute; left: 0; right: 0; top: 0; height: 44px; border-radius: 14px; background: #FF7A00; will-change: transform; pointer-events: none; }
        .side-it {
            position: relative; z-index: 1; display: flex; align-items: center; height: 44px;
            padding: 0 11px; border-radius: 14px; color: var(--on-surface-variant);
            font-size: 14px; font-weight: 600; white-space: nowrap; text-decoration: none;
            transition: color 200ms var(--ease);
        }
        .side-it:hover { color: var(--on-surface); }
        .side-it.on { color: #0A0A0C; }
        .side-it svg { width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
        @keyframes adminTabEnter {
            from { opacity: 0; transform: translate3d(0, 8px, 0); }
            to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .admin-tab-enter {
            animation: adminTabEnter 260ms var(--ease) both;
            will-change: transform, opacity;
        }
        @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
        }
        .skel {
            background: linear-gradient(90deg, var(--surface-low) 25%, var(--surface-mid) 50%, var(--surface-low) 75%);
            background-size: 200% 100%;
            animation: shimmer 1.2s ease-in-out infinite;
        }
        .side-lb { display: inline-block; margin-left: 12px; white-space: nowrap; will-change: transform, opacity; }
        input:focus-visible, textarea:focus-visible, select:focus-visible, button:focus-visible, a:focus-visible {
            outline: 2px solid #FF7A00;
            outline-offset: 2px;
        }
    </style>
</head>
<body class="min-h-screen antialiased selection:bg-[#FF7A00] selection:text-[#0A0A0C]">
    <div class="admin-shell">

        <!-- Spring-Animated Collapsible Sidebar -->
        <aside class="side-rail" id="side">
            <div>
                <div class="side-top">
                    <div class="side-logo" id="side-logo">
                        <img src="../images/optimized/My_Logo.png" alt="Logo" class="w-full h-full object-contain">
                    </div>
                    <span class="side-lb text-sm font-bold text-on-surface">Portfolio Studio</span>
                    <button class="side-col-btn" id="col" type="button" aria-label="Collapse sidebar" aria-expanded="true">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5 9 12l5.5 5.5"/></svg>
                    </button>
                </div>

                <nav class="side-list" id="side-list">
                    <span class="side-hl" id="hl"></span>
                    <?php foreach ($navItems as $key => $meta): ?>
                        <?php $active = ($tab === $key); ?>
                        <a href="?tab=<?= h($key) ?>" class="side-it <?= $active ? 'on' : '' ?>" title="<?= h($meta['label']) ?>">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><?= $meta['icon'] ?></svg>
                            <span class="side-lb"><?= h($meta['label']) ?></span>
                        </a>
                    <?php endforeach; ?>
                </nav>
            </div>

            <div class="flex flex-col gap-1.5 pt-4">
                <button id="theme-toggle" type="button" title="Toggle theme" class="side-it hover:bg-surface-low">
                    <svg class="dark:hidden" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
                    <svg class="hidden dark:block" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>
                    <span class="side-lb">Theme</span>
                </button>
                <a href="../index.php" target="_blank" title="View live site" class="side-it hover:bg-surface-low">
                    <svg viewBox="0 0 24 24"><path d="M7 17L17 7M17 7H8M17 7v9"/></svg>
                    <span class="side-lb">View live site</span>
                </a>
                <a href="logout.php" title="Sign out" class="side-it hover:bg-surface-low">
                    <svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>
                    <span class="side-lb">Sign out</span>
                </a>
            </div>
        </aside>

        <!-- Main Content -->
        <main class="flex-1 min-w-0 p-6 sm:p-10 w-full admin-tab-enter">
            <?php if ($flash): ?>
                <div class="mb-6 rounded-DEFAULT bg-surface-card px-5 py-3.5 text-sm font-semibold text-on-surface flex items-center gap-2.5">
                    <span class="w-2 h-2 rounded-full bg-accent"></span>
                    <span><?= h($flash) ?></span>
                </div>
            <?php endif; ?>
            <?php if ($error): ?>
                <div class="mb-6 rounded-DEFAULT bg-red-500/10 px-5 py-3.5 text-sm font-semibold text-red-600 dark:text-red-400">
                    <?= h($error) ?>
                </div>
            <?php endif; ?>

            <!-- OVERVIEW TAB -->
            <?php if ($tab === 'overview'): ?>
                <div class="flex flex-col gap-6">
                    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div>
                            <span class="text-xs font-semibold uppercase tracking-wider text-accent-text">Overview</span>
                            <h1 class="text-3xl font-bold tracking-tight text-on-surface mt-1">Welcome back, <?= h($profile['name'] ?? 'Daniel') ?></h1>
                        </div>
                        <div class="flex items-center gap-2.5">
                            <span class="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface-card text-xs font-semibold text-on-surface-variant">
                                <span class="w-2 h-2 rounded-full bg-accent"></span>
                                Live JSON Sync Active
                            </span>
                            <a href="?tab=projects" class="btn-tactile px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] text-xs font-semibold">+ New Project</a>
                        </div>
                    </div>

                    <!-- 4 Stat Cards -->
                    <div class="grid grid-cols-2 lg:grid-cols-4 gap-5">
                        <a href="?tab=projects" class="rounded-xl bg-surface-card p-6 hover:bg-surface-low transition-colors">
                            <div class="text-3xl font-bold tabular-nums text-on-surface"><?= str_pad((string)count($projects), 2, '0', STR_PAD_LEFT) ?></div>
                            <div class="text-xs font-semibold text-on-surface-variant mt-1">Projects</div>
                        </a>
                        <a href="?tab=experience" class="rounded-xl bg-surface-card p-6 hover:bg-surface-low transition-colors">
                            <div class="text-3xl font-bold tabular-nums text-on-surface"><?= str_pad((string)count($experience), 2, '0', STR_PAD_LEFT) ?></div>
                            <div class="text-xs font-semibold text-on-surface-variant mt-1">Experience</div>
                        </a>
                        <a href="?tab=experience" class="rounded-xl bg-surface-card p-6 hover:bg-surface-low transition-colors">
                            <div class="text-3xl font-bold tabular-nums text-on-surface"><?= str_pad((string)count($education), 2, '0', STR_PAD_LEFT) ?></div>
                            <div class="text-xs font-semibold text-on-surface-variant mt-1">Education</div>
                        </a>
                        <a href="?tab=credentials" class="rounded-xl bg-surface-card p-6 hover:bg-surface-low transition-colors">
                            <div class="text-3xl font-bold tabular-nums text-on-surface"><?= str_pad((string)(count($certifications) + count($achievements)), 2, '0', STR_PAD_LEFT) ?></div>
                            <div class="text-xs font-semibold text-on-surface-variant mt-1">Certs &amp; Awards</div>
                        </a>
                    </div>

                    <!-- 8 / 4 Content Split -->
                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        <!-- Left (8 cols): Recent Projects -->
                        <div class="lg:col-span-8 rounded-xl bg-surface-card p-6 flex flex-col gap-5">
                            <div class="flex items-center justify-between">
                                <h2 class="text-lg font-bold text-on-surface">Recent Projects</h2>
                                <a href="?tab=projects" class="text-xs font-semibold text-accent-text hover:underline">Manage all &rarr;</a>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <?php foreach (array_slice($projects, 0, 4) as $p): ?>
                                    <a href="?tab=projects&edit_project=<?= (int)$p['id'] ?>" class="rounded-lg bg-surface-low hover:bg-surface-mid p-3.5 flex items-center gap-3.5 transition-colors group">
                                        <div class="w-16 h-16 rounded-DEFAULT overflow-hidden bg-surface-card shrink-0">
                                            <img src="../<?= h($p['image']) ?>" alt="<?= h($p['title']) ?>" class="w-full h-full object-cover">
                                        </div>
                                        <div class="min-w-0 flex-1">
                                            <span class="text-[11px] font-semibold text-accent-text tabular-nums"><?= h($p['index']) ?> · <?= h($p['categoryLabel']) ?></span>
                                            <div class="text-sm font-bold text-on-surface truncate"><?= h($p['title']) ?></div>
                                            <div class="text-xs text-on-surface-variant truncate"><?= h($p['description']) ?></div>
                                        </div>
                                    </a>
                                <?php endforeach; ?>
                            </div>
                        </div>

                        <!-- Right (4 cols): Profile Snapshot & Quick Actions -->
                        <div class="lg:col-span-4 flex flex-col gap-6">
                            <div class="rounded-xl bg-surface-card p-6 flex flex-col gap-4">
                                <div class="flex items-center gap-3.5">
                                    <img src="../<?= h($profile['portrait'] ?? 'images/optimized/pf.jpg') ?>" alt="Portrait" class="w-12 h-12 rounded-full object-cover bg-surface-low">
                                    <div class="min-w-0">
                                        <div class="text-sm font-bold text-on-surface truncate"><?= h($profile['name'] ?? 'Daniel Cabanas') ?></div>
                                        <div class="text-xs text-on-surface-variant truncate"><?= h($profile['role'] ?? '') ?></div>
                                    </div>
                                </div>
                                <p class="text-xs text-on-surface-variant leading-relaxed"><?= h($profile['status'] ?? '') ?></p>
                                <a href="?tab=profile" class="btn-tactile w-full py-2.5 px-4 rounded-full bg-surface-low hover:bg-surface-mid text-xs font-semibold text-on-surface text-center">Edit Profile &amp; Hero Photos</a>
                            </div>

                            <div class="rounded-xl bg-surface-card p-6 flex flex-col gap-3">
                                <h3 class="text-sm font-bold text-on-surface">Quick Actions</h3>
                                <div class="flex flex-col gap-2">
                                    <a href="?tab=experience" class="px-4 py-2.5 rounded-DEFAULT bg-surface-low hover:bg-surface-mid text-xs font-semibold text-on-surface transition-colors">+ Add Experience / Education</a>
                                    <a href="?tab=credentials" class="px-4 py-2.5 rounded-DEFAULT bg-surface-low hover:bg-surface-mid text-xs font-semibold text-on-surface transition-colors">+ Upload Certificate / Award</a>
                                    <a href="?tab=security" class="px-4 py-2.5 rounded-DEFAULT bg-surface-low hover:bg-surface-mid text-xs font-semibold text-on-surface transition-colors">Update Admin Password</a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            <?php endif; ?>

            <!-- PROFILE & SKILLS TAB -->
            <?php if ($tab === 'profile'): ?>
                <div class="flex flex-col gap-6">
                    <div>
                        <span class="text-xs font-semibold uppercase tracking-wider text-accent-text">About You</span>
                        <h1 class="text-3xl font-bold tracking-tight text-on-surface mt-1">Profile &amp; Skills</h1>
                    </div>

                    <form method="POST" enctype="multipart/form-data" class="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-5">
                        <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                        <input type="hidden" name="action" value="save_profile">

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <label class="flex flex-col gap-1.5">
                                <span class="text-xs font-semibold text-on-surface-variant">Full Name</span>
                                <input name="name" value="<?= h($profile['name'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            </label>
                            <label class="flex flex-col gap-1.5">
                                <span class="text-xs font-semibold text-on-surface-variant">Role / Subtitle</span>
                                <input name="role" value="<?= h($profile['role'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            </label>
                            <label class="flex flex-col gap-1.5">
                                <span class="text-xs font-semibold text-on-surface-variant">Status Pill</span>
                                <input name="status" value="<?= h($profile['status'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            </label>
                            <label class="flex flex-col gap-1.5">
                                <span class="text-xs font-semibold text-on-surface-variant">Contact Email</span>
                                <input name="email" type="email" value="<?= h($profile['email'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            </label>
                        </div>

                        <label class="flex flex-col gap-1.5">
                            <span class="text-xs font-semibold text-on-surface-variant">Hero Headline</span>
                            <input name="headline" value="<?= h($profile['headline'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                        </label>

                        <label class="flex flex-col gap-1.5">
                            <span class="text-xs font-semibold text-on-surface-variant">Hero Short Bio</span>
                            <textarea name="heroBio" rows="2" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"><?= h($profile['heroBio'] ?? '') ?></textarea>
                        </label>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <label class="flex flex-col gap-1.5">
                                <span class="text-xs font-semibold text-on-surface-variant">About Paragraph 1</span>
                                <textarea name="about1" rows="4" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"><?= h($profile['about1'] ?? '') ?></textarea>
                            </label>
                            <label class="flex flex-col gap-1.5">
                                <span class="text-xs font-semibold text-on-surface-variant">About Paragraph 2</span>
                                <textarea name="about2" rows="4" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"><?= h($profile['about2'] ?? '') ?></textarea>
                            </label>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <label class="flex flex-col gap-1.5">
                                <span class="text-xs font-semibold text-on-surface-variant">Capabilities (one per line)</span>
                                <textarea name="capabilities" rows="4" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"><?= h(implode("\n", $profile['capabilities'] ?? [])) ?></textarea>
                            </label>
                            <label class="flex flex-col gap-1.5">
                                <span class="text-xs font-semibold text-on-surface-variant">Tools (one per line)</span>
                                <textarea name="tools" rows="4" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"><?= h(implode("\n", $profile['tools'] ?? [])) ?></textarea>
                            </label>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <label class="flex flex-col gap-1.5">
                                <span class="text-xs font-semibold text-on-surface-variant">Portrait Path</span>
                                <input name="portrait" value="<?= h($profile['portrait'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            </label>
                            <label class="flex flex-col gap-1.5">
                                <span class="text-xs font-semibold text-on-surface-variant">Or Upload New Portrait</span>
                                <input name="portrait_file" type="file" accept="image/*" class="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            </label>
                        </div>

                        <div class="pt-2">
                            <button type="submit" class="btn-tactile px-6 py-3 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">Save Profile</button>
                        </div>
                    </form>

                    <!-- Landing Page Hero Photos (4 Slots) -->
                    <?php $heroPhotos = $data['heroPhotos'] ?? ['images/optimized/The_Gallery_cover.jpg', 'images/optimized/pf.jpg', 'images/optimized/VS_cover.jpg', 'images/optimized/MURTO_poster.jpg']; ?>
                    <form method="POST" enctype="multipart/form-data" class="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-5">
                        <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                        <input type="hidden" name="action" value="save_hero_photos">
                        <div>
                            <h2 class="text-lg font-bold text-on-surface">Landing Page Hero Photos</h2>
                            <p class="text-xs text-on-surface-variant mt-0.5">Upload or set the 4 photos shown in the staggered Hero collage.</p>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <?php $slotLabels = ['Top Left', 'Top Right', 'Bottom Left', 'Bottom Right']; ?>
                            <?php for ($i = 0; $i < 4; $i++): ?>
                                <?php $hp = $heroPhotos[$i] ?? ''; ?>
                                <div class="rounded-lg bg-surface-low p-4 flex flex-col gap-3">
                                    <span class="text-xs font-semibold text-accent-text">0<?= $i + 1 ?> · <?= $slotLabels[$i] ?></span>
                                    <?php if ($hp): ?>
                                        <div class="aspect-[4/3] bg-surface-card overflow-hidden">
                                            <img src="../<?= h($hp) ?>" alt="Hero <?= $i + 1 ?>" class="w-full h-full object-cover">
                                        </div>
                                    <?php endif; ?>
                                    <input name="hero_photo_path_<?= $i ?>" value="<?= h($hp) ?>" placeholder="Image path" class="px-3 py-2 rounded-DEFAULT bg-surface-card text-xs text-on-surface border-0">
                                    <input name="hero_photo_file_<?= $i ?>" type="file" accept="image/*" class="text-xs text-on-surface-variant">
                                </div>
                            <?php endfor; ?>
                        </div>
                        <!-- Hero Cutout PNG Upload -->
                        <?php $heroCutout = $data['heroCutout'] ?? 'images/hero-cutout.png'; ?>
                        <div class="rounded-lg bg-surface-low p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div class="flex flex-col gap-1">
                                <span class="text-xs font-semibold text-accent-text">Foreground Self-Portrait Cutout (Transparent PNG)</span>
                                <span class="text-xs text-on-surface-variant">Export your Photoshop cutout layer as PNG with transparency and upload it here.</span>
                            </div>
                            <div class="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                                <input name="hero_cutout_path" value="<?= h($heroCutout) ?>" placeholder="images/hero-cutout.png" class="px-3 py-2 rounded-DEFAULT bg-surface-card text-xs text-on-surface border-0">
                                <input name="hero_cutout_file" type="file" accept="image/png,image/webp" class="text-xs text-on-surface-variant">
                            </div>
                        </div>

                        <div>
                            <button type="submit" class="btn-tactile px-6 py-3 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">Save Hero Photos</button>
                        </div>
                    </form>
                </div>
            <?php endif; ?>

            <!-- PROJECTS TAB -->
            <?php if ($tab === 'projects'): ?>
                <?php
                    $editingProject = null;
                    if (isset($_GET['edit_project'])) {
                        $editTargetId = (int)$_GET['edit_project'];
                        foreach ($projects as $proj) {
                            if ((int)$proj['id'] === $editTargetId) {
                                $editingProject = $proj;
                                break;
                            }
                        }
                    }
                    $isEdit = $editingProject !== null;
                ?>
                <div class="flex flex-col gap-8">
                    <div>
                        <span class="text-xs font-semibold uppercase tracking-wider text-accent-text">Your Work</span>
                        <h1 class="text-3xl font-bold tracking-tight text-on-surface mt-1">Projects</h1>
                    </div>

                    <!-- Add / Edit Project Form -->
                    <form method="POST" action="?tab=projects" enctype="multipart/form-data" class="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-5">
                        <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                        <input type="hidden" name="action" value="<?= $isEdit ? 'update_project' : 'add_project' ?>">
                        <?php if ($isEdit): ?>
                            <input type="hidden" name="id" value="<?= (int)$editingProject['id'] ?>">
                        <?php endif; ?>

                        <div class="flex items-center justify-between gap-4">
                            <h2 class="text-lg font-bold text-on-surface"><?= $isEdit ? 'Edit Project: ' . h($editingProject['title']) : 'Add New Project' ?></h2>
                            <?php if ($isEdit): ?>
                                <a href="?tab=projects" class="px-3.5 py-1.5 rounded-full bg-surface-low hover:bg-surface-mid text-xs font-semibold text-on-surface-variant">Cancel Edit</a>
                            <?php endif; ?>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <input name="title" required placeholder="Project Title" value="<?= h($editingProject['title'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <select name="category" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                                <?php $selCat = $editingProject['category'] ?? 'blender'; ?>
                                <option value="blender" <?= $selCat === 'blender' ? 'selected' : '' ?>>3D / Blender</option>
                                <option value="animation" <?= $selCat === 'animation' ? 'selected' : '' ?>>Animation</option>
                                <option value="photography" <?= $selCat === 'photography' ? 'selected' : '' ?>>Photography</option>
                                <option value="graphic" <?= $selCat === 'graphic' ? 'selected' : '' ?>>Graphic Design</option>
                            </select>
                            <input name="tags" placeholder="Tags (comma-separated, e.g. Blender, ArchViz)" value="<?= h(implode(', ', $editingProject['tags'] ?? [])) ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="image" placeholder="Cover Image Path (e.g. images/optimized/VS_cover.jpg)" value="<?= h($editingProject['image'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="project_image_file" type="file" accept="image/*" class="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0 sm:col-span-2">
                        </div>

                        <textarea name="description" rows="2" required placeholder="Short card subtitle / summary" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"><?= h($editingProject['description'] ?? '') ?></textarea>

                        <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
                            <input name="year" placeholder="Year (e.g. 2024)" value="<?= h($editingProject['year'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <textarea name="details" rows="3" placeholder="Full story / synopsis shown when the project card expands" class="sm:col-span-3 px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"><?= h($editingProject['details'] ?? '') ?></textarea>
                        </div>

                        <!-- Click Action / Conditions -->
                        <div class="rounded-lg bg-surface-low/60 p-4 flex flex-col gap-3">
                            <span class="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Action &amp; Display Conditions (fill one or more)</span>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input name="link" placeholder="External Link URL (View Project)" value="<?= h($editingProject['link'] ?? '') ?>" class="px-4 py-2.5 rounded-DEFAULT bg-surface-card text-sm text-on-surface border-0">
                                <input name="video" placeholder="Video Path (e.g. videos/MURTO.mp4)" value="<?= h($editingProject['video'] ?? '') ?>" class="px-4 py-2.5 rounded-DEFAULT bg-surface-card text-sm text-on-surface border-0">
                                <input name="credits" placeholder="Video Credits (optional)" value="<?= h($editingProject['credits'] ?? '') ?>" class="px-4 py-2.5 rounded-DEFAULT bg-surface-card text-sm text-on-surface border-0">
                                <input name="glb" placeholder="3D Model Path (e.g. models/Old_Sagay_Campus.glb)" value="<?= h($editingProject['glb'] ?? '') ?>" class="px-4 py-2.5 rounded-DEFAULT bg-surface-card text-sm text-on-surface border-0">
                            </div>
                            <textarea name="gallery" rows="3" placeholder="Gallery Image Paths (one per line, e.g. images/1.png)" class="px-4 py-2.5 rounded-DEFAULT bg-surface-card text-sm text-on-surface border-0"><?= h(implode("\n", $editingProject['gallery'] ?? [])) ?></textarea>
                        </div>

                        <div class="flex items-center gap-3">
                            <button type="submit" class="btn-tactile px-6 py-3 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">
                                <?= $isEdit ? 'Save Changes' : '+ Add Project' ?>
                            </button>
                            <?php if ($isEdit): ?>
                                <a href="?tab=projects" class="px-5 py-3 rounded-full bg-surface-low text-sm font-semibold text-on-surface-variant hover:text-on-surface">Cancel</a>
                            <?php endif; ?>
                        </div>
                    </form>

                    <!-- Existing Projects -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 items-start">
                        <?php foreach ($projects as $p): ?>
                            <div class="rounded-xl bg-surface-card overflow-hidden flex flex-col justify-between">
                                <div class="bg-surface-low overflow-hidden flex items-center justify-center">
                                    <img src="../<?= h($p['image']) ?>" alt="<?= h($p['title']) ?>" class="w-full h-auto object-contain block">
                                </div>
                                <div class="p-5 flex items-start justify-between gap-3">
                                    <div>
                                        <span class="text-xs font-semibold text-accent-text tabular-nums"><?= h($p['index']) ?> · <?= h($p['categoryLabel']) ?></span>
                                        <h3 class="text-lg font-bold text-on-surface"><?= h($p['title']) ?></h3>
                                        <p class="text-sm text-on-surface-variant mt-0.5"><?= h($p['description']) ?></p>
                                    </div>
                                    <div class="flex items-center gap-2 shrink-0">
                                        <a href="?tab=projects&edit_project=<?= (int)$p['id'] ?>" class="px-3 py-1.5 rounded-full bg-surface-low hover:bg-accent hover:text-[#0A0A0C] text-xs font-semibold text-on-surface transition-colors">Edit</a>
                                        <form method="POST" onsubmit="return confirm('Delete this project?')">
                                            <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                                            <input type="hidden" name="action" value="delete_project">
                                            <input type="hidden" name="id" value="<?= (int)$p['id'] ?>">
                                            <button type="submit" class="px-3 py-1.5 rounded-full bg-surface-low hover:bg-red-500/15 hover:text-red-500 text-xs font-semibold text-on-surface-variant transition-colors">Delete</button>
                                        </form>
                                    </div>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    </div>
                </div>
            <?php endif; ?>

            <!-- EXPERIENCE & EDUCATION TAB -->
            <?php if ($tab === 'experience'): ?>
                <?php
                    $editExpIdx = isset($_GET['edit_exp']) && isset($experience[(int)$_GET['edit_exp']]) ? (int)$_GET['edit_exp'] : null;
                    $editExp = $editExpIdx !== null ? $experience[$editExpIdx] : null;
                    $editEduIdx = isset($_GET['edit_edu']) && isset($education[(int)$_GET['edit_edu']]) ? (int)$_GET['edit_edu'] : null;
                    $editEdu = $editEduIdx !== null ? $education[$editEduIdx] : null;
                ?>
                <div class="flex flex-col gap-8">
                    <div>
                        <span class="text-xs font-semibold uppercase tracking-wider text-accent-text">Background</span>
                        <h1 class="text-3xl font-bold tracking-tight text-on-surface mt-1">Experience &amp; Education</h1>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <!-- Add / Edit Experience -->
                        <form method="POST" action="?tab=experience" enctype="multipart/form-data" class="rounded-xl bg-surface-card p-6 flex flex-col gap-4">
                            <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                            <input type="hidden" name="action" value="<?= $editExp ? 'update_experience' : 'add_experience' ?>">
                            <?php if ($editExp): ?>
                                <input type="hidden" name="idx" value="<?= $editExpIdx ?>">
                            <?php endif; ?>
                            <div class="flex items-center justify-between gap-2">
                                <h2 class="text-lg font-bold text-on-surface"><?= $editExp ? 'Edit Experience' : 'Add Experience' ?></h2>
                                <?php if ($editExp): ?>
                                    <a href="?tab=experience" class="text-xs font-semibold text-on-surface-variant hover:text-on-surface">Cancel</a>
                                <?php endif; ?>
                            </div>
                            <input name="period" required placeholder="Period (e.g. 2024 — Present)" value="<?= h($editExp['period'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="role" required placeholder="Role / Title" value="<?= h($editExp['role'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="org" required placeholder="Company / Studio" value="<?= h($editExp['org'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <textarea name="summary" rows="2" placeholder="Brief summary" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"><?= h($editExp['summary'] ?? '') ?></textarea>
                            <textarea name="images_paths" rows="2" placeholder="Saved image paths (one per line, optional)" class="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-xs text-on-surface border-0"><?= h(implode("\n", $editExp['images'] ?? [])) ?></textarea>
                            <label class="flex flex-col gap-1">
                                <span class="text-xs font-semibold text-on-surface-variant">Upload Multiple Photos (Carousel)</span>
                                <input name="exp_images[]" type="file" accept="image/*" multiple class="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            </label>
                            <button type="submit" class="btn-tactile self-start px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold"><?= $editExp ? 'Save Changes' : '+ Add Experience' ?></button>
                        </form>

                        <!-- Add / Edit Education -->
                        <form method="POST" action="?tab=experience" class="rounded-xl bg-surface-card p-6 flex flex-col gap-4">
                            <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                            <input type="hidden" name="action" value="<?= $editEdu ? 'update_education' : 'add_education' ?>">
                            <?php if ($editEdu): ?>
                                <input type="hidden" name="idx" value="<?= $editEduIdx ?>">
                            <?php endif; ?>
                            <div class="flex items-center justify-between gap-2">
                                <h2 class="text-lg font-bold text-on-surface"><?= $editEdu ? 'Edit Education' : 'Add Education' ?></h2>
                                <?php if ($editEdu): ?>
                                    <a href="?tab=experience" class="text-xs font-semibold text-on-surface-variant hover:text-on-surface">Cancel</a>
                                <?php endif; ?>
                            </div>
                            <input name="period" required placeholder="Period (e.g. 2022 — 2026)" value="<?= h($editEdu['period'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="degree" required placeholder="Degree / Program" value="<?= h($editEdu['degree'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="school" required placeholder="University / School" value="<?= h($editEdu['school'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <textarea name="summary" rows="2" placeholder="Brief focus / honors" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"><?= h($editEdu['summary'] ?? '') ?></textarea>
                            <button type="submit" class="btn-tactile self-start px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold"><?= $editEdu ? 'Save Changes' : '+ Add Education' ?></button>
                        </form>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div class="rounded-xl bg-surface-card p-6 flex flex-col gap-3">
                            <h3 class="text-base font-bold text-on-surface">Saved Experience</h3>
                            <?php foreach ($experience as $idx => $e): ?>
                                <div class="rounded-lg bg-surface-low p-4 flex items-start justify-between gap-3">
                                    <div>
                                        <span class="text-xs font-semibold text-accent-text tabular-nums"><?= h($e['period']) ?></span>
                                        <div class="text-sm font-bold text-on-surface"><?= h($e['role']) ?></div>
                                        <div class="text-xs text-on-surface-variant"><?= h($e['org']) ?></div>
                                    </div>
                                    <div class="flex items-center gap-3 shrink-0">
                                        <a href="?tab=experience&edit_exp=<?= (int)$idx ?>" class="text-xs font-semibold text-on-surface hover:text-accent-text">Edit</a>
                                        <form method="POST">
                                            <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                                            <input type="hidden" name="action" value="delete_experience">
                                            <input type="hidden" name="idx" value="<?= (int)$idx ?>">
                                            <button type="submit" class="text-xs font-semibold text-on-surface-variant hover:text-red-500">Delete</button>
                                        </form>
                                    </div>
                                </div>
                            <?php endforeach; ?>
                        </div>

                        <div class="rounded-xl bg-surface-card p-6 flex flex-col gap-3">
                            <h3 class="text-base font-bold text-on-surface">Saved Education</h3>
                            <?php foreach ($education as $idx => $ed): ?>
                                <div class="rounded-lg bg-surface-low p-4 flex items-start justify-between gap-3">
                                    <div>
                                        <span class="text-xs font-semibold text-accent-text tabular-nums"><?= h($ed['period']) ?></span>
                                        <div class="text-sm font-bold text-on-surface"><?= h($ed['degree']) ?></div>
                                        <div class="text-xs text-on-surface-variant"><?= h($ed['school']) ?></div>
                                    </div>
                                    <div class="flex items-center gap-3 shrink-0">
                                        <a href="?tab=experience&edit_edu=<?= (int)$idx ?>" class="text-xs font-semibold text-on-surface hover:text-accent-text">Edit</a>
                                        <form method="POST">
                                            <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                                            <input type="hidden" name="action" value="delete_education">
                                            <input type="hidden" name="idx" value="<?= (int)$idx ?>">
                                            <button type="submit" class="text-xs font-semibold text-on-surface-variant hover:text-red-500">Delete</button>
                                        </form>
                                    </div>
                                </div>
                            <?php endforeach; ?>
                        </div>
                    </div>
                </div>
            <?php endif; ?>

            <!-- CERTIFICATIONS & ACHIEVEMENTS TAB -->
            <?php if ($tab === 'credentials'): ?>
                <?php
                    $editCertIdx = isset($_GET['edit_cert']) && isset($certifications[(int)$_GET['edit_cert']]) ? (int)$_GET['edit_cert'] : null;
                    $editCert = $editCertIdx !== null ? $certifications[$editCertIdx] : null;
                    $editAchIdx = isset($_GET['edit_ach']) && isset($achievements[(int)$_GET['edit_ach']]) ? (int)$_GET['edit_ach'] : null;
                    $editAch = $editAchIdx !== null ? $achievements[$editAchIdx] : null;
                ?>
                <div class="flex flex-col gap-8">
                    <div>
                        <span class="text-xs font-semibold uppercase tracking-wider text-accent-text">Credibility</span>
                        <h1 class="text-3xl font-bold tracking-tight text-on-surface mt-1">Certifications &amp; Achievements</h1>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <form method="POST" action="?tab=credentials" enctype="multipart/form-data" class="rounded-xl bg-surface-card p-6 flex flex-col gap-4">
                            <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                            <input type="hidden" name="action" value="<?= $editCert ? 'update_certification' : 'add_certification' ?>">
                            <?php if ($editCert): ?>
                                <input type="hidden" name="idx" value="<?= $editCertIdx ?>">
                            <?php endif; ?>
                            <div class="flex items-center justify-between gap-2">
                                <h2 class="text-lg font-bold text-on-surface"><?= $editCert ? 'Edit Certification' : 'Add Certification' ?></h2>
                                <?php if ($editCert): ?>
                                    <a href="?tab=credentials" class="text-xs font-semibold text-on-surface-variant hover:text-on-surface">Cancel</a>
                                <?php endif; ?>
                            </div>
                            <input name="year" required placeholder="Year (e.g. 2025)" value="<?= h($editCert['year'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="title" required placeholder="Certificate Title" value="<?= h($editCert['title'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="issuer" required placeholder="Issuer / Organization" value="<?= h($editCert['issuer'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="image" placeholder="Certificate Image Path (optional)" value="<?= h($editCert['image'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="cert_image_file" type="file" accept="image/*" class="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <button type="submit" class="btn-tactile self-start px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold"><?= $editCert ? 'Save Changes' : '+ Add Certification' ?></button>
                        </form>

                        <form method="POST" action="?tab=credentials" enctype="multipart/form-data" class="rounded-xl bg-surface-card p-6 flex flex-col gap-4">
                            <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                            <input type="hidden" name="action" value="<?= $editAch ? 'update_achievement' : 'add_achievement' ?>">
                            <?php if ($editAch): ?>
                                <input type="hidden" name="idx" value="<?= $editAchIdx ?>">
                            <?php endif; ?>
                            <div class="flex items-center justify-between gap-2">
                                <h2 class="text-lg font-bold text-on-surface"><?= $editAch ? 'Edit Achievement' : 'Add Achievement' ?></h2>
                                <?php if ($editAch): ?>
                                    <a href="?tab=credentials" class="text-xs font-semibold text-on-surface-variant hover:text-on-surface">Cancel</a>
                                <?php endif; ?>
                            </div>
                            <input name="year" required placeholder="Year (e.g. 2025)" value="<?= h($editAch['year'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="title" required placeholder="Achievement / Award Title" value="<?= h($editAch['title'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="context" required placeholder="Event / Competition / Showcase" value="<?= h($editAch['context'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <textarea name="summary" rows="2" placeholder="Brief description" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"><?= h($editAch['summary'] ?? '') ?></textarea>
                            <input name="image" placeholder="Award Image Path (optional)" value="<?= h($editAch['image'] ?? '') ?>" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="ach_image_file" type="file" accept="image/*" class="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <button type="submit" class="btn-tactile self-start px-5 py-2.5 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold"><?= $editAch ? 'Save Changes' : '+ Add Achievement' ?></button>
                        </form>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div class="rounded-xl bg-surface-card p-6 flex flex-col gap-3">
                            <h3 class="text-base font-bold text-on-surface">Saved Certifications</h3>
                            <?php foreach ($certifications as $idx => $c): ?>
                                <div class="rounded-lg bg-surface-low p-4 flex items-start justify-between gap-3">
                                    <div>
                                        <span class="text-xs font-semibold text-accent-text tabular-nums"><?= h($c['year']) ?></span>
                                        <div class="text-sm font-bold text-on-surface"><?= h($c['title']) ?></div>
                                        <div class="text-xs text-on-surface-variant"><?= h($c['issuer']) ?></div>
                                    </div>
                                    <div class="flex items-center gap-3 shrink-0">
                                        <a href="?tab=credentials&edit_cert=<?= (int)$idx ?>" class="text-xs font-semibold text-on-surface hover:text-accent-text">Edit</a>
                                        <form method="POST">
                                            <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                                            <input type="hidden" name="action" value="delete_certification">
                                            <input type="hidden" name="idx" value="<?= (int)$idx ?>">
                                            <button type="submit" class="text-xs font-semibold text-on-surface-variant hover:text-red-500">Delete</button>
                                        </form>
                                    </div>
                                </div>
                            <?php endforeach; ?>
                        </div>

                        <div class="rounded-xl bg-surface-card p-6 flex flex-col gap-3">
                            <h3 class="text-base font-bold text-on-surface">Saved Achievements</h3>
                            <?php foreach ($achievements as $idx => $a): ?>
                                <div class="rounded-lg bg-surface-low p-4 flex items-start justify-between gap-3">
                                    <div>
                                        <span class="text-xs font-semibold text-accent-text tabular-nums"><?= h($a['year']) ?> · <?= h($a['context']) ?></span>
                                        <div class="text-sm font-bold text-on-surface"><?= h($a['title']) ?></div>
                                    </div>
                                    <div class="flex items-center gap-3 shrink-0">
                                        <a href="?tab=credentials&edit_ach=<?= (int)$idx ?>" class="text-xs font-semibold text-on-surface hover:text-accent-text">Edit</a>
                                        <form method="POST">
                                            <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                                            <input type="hidden" name="action" value="delete_achievement">
                                            <input type="hidden" name="idx" value="<?= (int)$idx ?>">
                                            <button type="submit" class="text-xs font-semibold text-on-surface-variant hover:text-red-500">Delete</button>
                                        </form>
                                    </div>
                                </div>
                            <?php endforeach; ?>
                        </div>
                    </div>
                </div>
            <?php endif; ?>

            <!-- ADDITIONAL WORKS TAB -->
            <?php if ($tab === 'archive'): ?>
                <?php
                    $archiveCats = [
                        'blender' => 'Blender',
                        'animation' => 'Animation',
                        'photography' => 'Photography',
                        'graphic' => 'Graphic Design'
                    ];
                    $archiveData = $data['additionalWorks'] ?? [];
                ?>
                <div class="flex flex-col gap-8">
                    <div>
                        <span class="text-xs font-semibold uppercase tracking-wider text-accent-text">Image Accordion</span>
                        <h1 class="text-3xl font-bold tracking-tight text-on-surface mt-1">Additional Works</h1>
                    </div>

                    <form method="POST" action="?tab=archive" enctype="multipart/form-data" class="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-4">
                        <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                        <input type="hidden" name="action" value="add_archive">
                        <h2 class="text-lg font-bold text-on-surface">Add Archive Slot</h2>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <select name="category" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                                <?php foreach ($archiveCats as $ck => $cl): ?>
                                    <option value="<?= h($ck) ?>"><?= h($cl) ?></option>
                                <?php endforeach; ?>
                            </select>
                            <input name="title" required placeholder="Title (e.g. Clay Model & Geometry)" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="sub_category" required placeholder="Label (e.g. Hard Surface)" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="engine" placeholder="Tool / Spec (e.g. Cycles / 35mm)" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="image" placeholder="Image Path (optional)" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                            <input name="archive_image_file" type="file" accept="image/*" class="px-4 py-2.5 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                        </div>
                        <textarea name="description" rows="2" placeholder="Short description" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0"></textarea>
                        <div>
                            <button type="submit" class="btn-tactile px-6 py-3 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">+ Add to Archive</button>
                        </div>
                    </form>

                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <?php foreach ($archiveCats as $ck => $cl): ?>
                            <?php $items = $archiveData[$ck] ?? []; ?>
                            <div class="rounded-xl bg-surface-card p-6 flex flex-col gap-3">
                                <div class="flex items-center justify-between">
                                    <h3 class="text-base font-bold text-on-surface"><?= h($cl) ?></h3>
                                    <span class="text-xs font-semibold text-accent-text tabular-nums"><?= str_pad((string)count($items), 2, '0', STR_PAD_LEFT) ?></span>
                                </div>
                                <?php if (empty($items)): ?>
                                    <p class="text-xs text-on-surface-variant">Using default placeholder slots until you add custom items.</p>
                                <?php endif; ?>
                                <?php foreach ($items as $idx => $it): ?>
                                    <div class="rounded-lg bg-surface-low p-3.5 flex items-center justify-between gap-3">
                                        <div class="flex items-center gap-3 min-w-0">
                                            <?php if (!empty($it['image'])): ?>
                                                <img src="../<?= h($it['image']) ?>" alt="" class="w-12 h-12 rounded-DEFAULT object-cover shrink-0 bg-surface-card">
                                            <?php endif; ?>
                                            <div class="min-w-0">
                                                <span class="text-[11px] font-semibold text-accent-text tabular-nums"><?= h($it['slot']) ?> · <?= h($it['category']) ?></span>
                                                <div class="text-sm font-bold text-on-surface truncate"><?= h($it['title']) ?></div>
                                            </div>
                                        </div>
                                        <form method="POST" action="?tab=archive">
                                            <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                                            <input type="hidden" name="action" value="delete_archive">
                                            <input type="hidden" name="category" value="<?= h($ck) ?>">
                                            <input type="hidden" name="idx" value="<?= (int)$idx ?>">
                                            <button type="submit" class="text-xs font-semibold text-on-surface-variant hover:text-red-500">Delete</button>
                                        </form>
                                    </div>
                                <?php endforeach; ?>
                            </div>
                        <?php endforeach; ?>
                    </div>
                </div>
            <?php endif; ?>

            <!-- SECURITY TAB -->
            <?php if ($tab === 'security'): ?>
                <div class="flex flex-col gap-6 max-w-lg">
                    <div>
                        <span class="text-xs font-semibold uppercase tracking-wider text-accent-text">Administration</span>
                        <h1 class="text-3xl font-bold tracking-tight text-on-surface mt-1">Security</h1>
                    </div>

                    <form method="POST" class="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-4">
                        <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">
                        <input type="hidden" name="action" value="change_password">
                        <h2 class="text-lg font-bold text-on-surface">Change Admin Password</h2>
                        <input name="current_password" type="password" required placeholder="Current password" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                        <input name="new_password" type="password" required placeholder="New password (min 6 chars)" class="px-4 py-3 rounded-DEFAULT bg-surface-low text-sm text-on-surface border-0">
                        <button type="submit" class="btn-tactile self-start px-6 py-3 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold">Update Password</button>
                    </form>
                </div>
            <?php endif; ?>
        </main>
    </div>

    <script>
        document.getElementById('theme-toggle').addEventListener('click', () => {
            const isDark = document.documentElement.classList.toggle('dark');
            try { localStorage.setItem('portfolio-theme', isDark ? 'dark' : 'light'); } catch (e) {}
        });

        // Spring-Animated Sidebar Collapse (DesignBookmark Motion Engine)
        (() => {
            const side = document.getElementById('side');
            const col = document.getElementById('col');
            const hl = document.getElementById('hl');
            const logo = document.getElementById('side-logo');
            if (!side || !col || !hl) return;

            const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
            const S = (x, k = 300, c = 26) => ({ x, v: 0, t: x, k, c });
            const step = (s, dt) => {
                const a = -s.k * (s.x - s.t) - s.c * s.v;
                s.v += a * dt;
                s.x += s.v * dt;
            };

            let open = true;
            try { if (localStorage.getItem('admin-sidebar-open') === '0') open = false; } catch (e) {}

            const labels = [...side.querySelectorAll('.side-lb')].map(el => ({ el, s: S(open ? 1 : 0, 300, 26) }));
            const activeItem = side.querySelector('.side-it.on');
            const initY = activeItem ? activeItem.offsetTop : 0;
            let startY = initY;
            try {
                const savedY = sessionStorage.getItem('admin-prev-tab-y');
                if (savedY !== null) startY = parseFloat(savedY);
                sessionStorage.setItem('admin-prev-tab-y', String(initY));
            } catch (e) {}

            const navLinks = [...side.querySelectorAll('#side-list .side-it')];
            const mainEl = document.querySelector('main');

            const skeletonHTML = `
                <div class="flex flex-col gap-8">
                    <div class="flex flex-col gap-2">
                        <div class="skel h-3 w-24 rounded-full"></div>
                        <div class="skel h-9 w-64 rounded-DEFAULT"></div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-5">
                        <div class="rounded-xl bg-surface-card p-6 flex flex-col gap-3">
                            <div class="skel h-8 w-16 rounded-DEFAULT"></div>
                            <div class="skel h-3 w-24 rounded-full"></div>
                        </div>
                        <div class="rounded-xl bg-surface-card p-6 flex flex-col gap-3">
                            <div class="skel h-8 w-16 rounded-DEFAULT"></div>
                            <div class="skel h-3 w-24 rounded-full"></div>
                        </div>
                        <div class="rounded-xl bg-surface-card p-6 flex flex-col gap-3">
                            <div class="skel h-8 w-16 rounded-DEFAULT"></div>
                            <div class="skel h-3 w-24 rounded-full"></div>
                        </div>
                    </div>
                    <div class="rounded-xl bg-surface-card p-6 sm:p-8 flex flex-col gap-4">
                        <div class="skel h-5 w-44 rounded-DEFAULT"></div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div class="skel h-12 w-full rounded-DEFAULT"></div>
                            <div class="skel h-12 w-full rounded-DEFAULT"></div>
                        </div>
                        <div class="skel h-24 w-full rounded-DEFAULT"></div>
                        <div class="skel h-11 w-36 rounded-full"></div>
                    </div>
                </div>
            `;

            navLinks.forEach((link) => {
                link.addEventListener('click', async (e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    const href = link.getAttribute('href');
                    if (!href) return;

                    // 1. Immediately spring active pill to clicked tab
                    navLinks.forEach(l => l.classList.remove('on'));
                    link.classList.add('on');
                    Y.t = link.offsetTop;
                    wake();

                    // 2. Gently fade out current content
                    if (mainEl) {
                        mainEl.classList.remove('admin-tab-enter');
                        mainEl.style.transition = 'opacity 140ms cubic-bezier(0.22, 1, 0.36, 1), transform 140ms cubic-bezier(0.22, 1, 0.36, 1)';
                        mainEl.style.opacity = '0';
                        mainEl.style.transform = 'translate3d(0, 8px, 0)';
                    }

                    // 3. Fetch tab HTML in parallel with brief fade-out, then glide & fade in
                    try {
                        const [res] = await Promise.all([
                            fetch(href, { headers: { 'X-Requested-With': 'fetch' } }),
                            new Promise(r => setTimeout(r, 130))
                        ]);
                        const html = await res.text();
                        const doc = new DOMParser().parseFromString(html, 'text/html');
                        const nextMain = doc.querySelector('main');
                        if (nextMain && mainEl) {
                            mainEl.innerHTML = nextMain.innerHTML;
                            history.pushState({}, '', href);
                            if (window.bindImageCompressors) window.bindImageCompressors();
                            mainEl.style.transition = 'none';
                            mainEl.style.opacity = '0';
                            mainEl.style.transform = 'translate3d(0, 14px, 0)';
                            void mainEl.offsetWidth;
                            mainEl.style.transition = 'opacity 320ms cubic-bezier(0.22, 1, 0.36, 1), transform 320ms cubic-bezier(0.22, 1, 0.36, 1)';
                            mainEl.style.opacity = '1';
                            mainEl.style.transform = 'translate3d(0, 0, 0)';
                        } else {
                            window.location.href = href;
                        }
                    } catch (err) {
                        window.location.href = href;
                    }
                });
            });

            window.addEventListener('popstate', () => window.location.reload());

            const W = S(open ? 248 : 70, 260, 24);
            const R = S(open ? 0 : 1, 300, 22);
            const Y = S(startY, 380, 28);
            Y.t = initY;

            let rafId = null;
            let last = 0;

            function isMoving(s) {
                return Math.abs(s.x - s.t) > 0.05 || Math.abs(s.v) > 0.05;
            }

            function renderFrame() {
                side.style.width = W.x.toFixed(1) + 'px';
                col.firstElementChild.style.transform = `rotate(${(180 * R.x).toFixed(1)}deg)`;
                col.style.right = (clamp(R.x, 0, 1) * 3).toFixed(1) + 'px';
                if (logo) logo.style.opacity = clamp(1 - R.x * 2, 0, 1).toFixed(2);
                labels.forEach(l => {
                    const o = clamp(l.s.x, 0, 1);
                    l.el.style.opacity = o.toFixed(2);
                    l.el.style.transform = `translate3d(${((1 - o) * -10).toFixed(1)}px, 0, 0)`;
                });
                hl.style.transform = `translate3d(0, ${Y.x.toFixed(1)}px, 0)`;
            }

            function loop(now) {
                const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
                last = now;
                for (let k = 0; k < 4; k++) {
                    step(W, dt / 4);
                    step(R, dt / 4);
                    step(Y, dt / 4);
                    labels.forEach(l => step(l.s, dt / 4));
                }
                renderFrame();

                const active = isMoving(W) || isMoving(R) || isMoving(Y) || labels.some(l => isMoving(l.s));
                if (active) {
                    rafId = requestAnimationFrame(loop);
                } else {
                    W.x = W.t; R.x = R.t; Y.x = Y.t;
                    labels.forEach(l => { l.s.x = l.s.t; });
                    renderFrame();
                    rafId = null;
                    last = 0;
                }
            }

            function wake() {
                if (!rafId) {
                    last = 0;
                    rafId = requestAnimationFrame(loop);
                }
            }

            function setOpen(o) {
                open = o;
                try { localStorage.setItem('admin-sidebar-open', o ? '1' : '0'); } catch (e) {}
                col.setAttribute('aria-expanded', String(o));
                col.setAttribute('aria-label', o ? 'Collapse sidebar' : 'Expand sidebar');
                W.t = o ? 248 : 70;
                R.t = o ? 0 : 1;
                labels.forEach((l, i) => {
                    if (o) {
                        setTimeout(() => { if (open) { l.s.t = 1; wake(); } }, 50 + i * 35);
                    } else {
                        l.s.t = 0;
                    }
                });
                wake();
            }

            col.addEventListener('click', () => setOpen(!open));
            renderFrame();
            if (isMoving(Y)) wake();
        })();

        // Auto-resize & compress large images (> 1.5MB) in browser before upload
        window.bindImageCompressors = function () {
            document.querySelectorAll('input[type="file"][accept*="image"]').forEach((input) => {
                if (input.dataset.compressBound) return;
                input.dataset.compressBound = '1';
                input.addEventListener('change', async () => {
                const file = input.files && input.files[0];
                if (!file || file.size <= 1.5 * 1024 * 1024) return;
                try {
                    const img = await new Promise((resolve, reject) => {
                        const i = new Image();
                        i.onload = () => resolve(i);
                        i.onerror = reject;
                        i.src = URL.createObjectURL(file);
                    });
                    const maxDim = 1600;
                    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
                    const w = Math.round(img.width * scale);
                    const h = Math.round(img.height * scale);
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    URL.revokeObjectURL(img.src);

                    const isPng = file.type === 'image/png';
                    const outType = isPng ? 'image/png' : 'image/jpeg';
                    const blob = await new Promise((resolve) => canvas.toBlob(resolve, outType, isPng ? undefined : 0.86));
                    if (!blob) return;
                    const ext = isPng ? '.png' : '.jpg';
                    const baseName = file.name.replace(/\.[^.]+$/, '') + ext;
                    const compressed = new File([blob], baseName, { type: outType });
                    const dt = new DataTransfer();
                    dt.items.add(compressed);
                    input.files = dt.files;
                } catch (err) {
                    console.warn('Image compression skipped:', err);
                }
            });
            });
        };
        window.bindImageCompressors();
    </script>
</body>
</html>
