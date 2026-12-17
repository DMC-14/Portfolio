<?php
require_once __DIR__ . '/auth.php';

if (is_logged_in()) {
    header('Location: dashboard.php');
    exit;
}

$error = '';
$notice = isset($_GET['logged_out']) ? 'You have been signed out.' : '';
$cfg = get_admin_config();
$now = time();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        $error = 'Invalid session token. Please refresh and try again.';
    } elseif (!empty($cfg['locked_until']) && $cfg['locked_until'] > $now) {
        $mins = (int)ceil(($cfg['locked_until'] - $now) / 60);
        $error = "Too many failed attempts. Try again in {$mins} minute(s).";
    } else {
        $identity = trim($_POST['identity'] ?? '');
        $password = (string)($_POST['password'] ?? '');
        $remember = !empty($_POST['remember']);

        $validUser = (strcasecmp($identity, $cfg['username'] ?? 'admin') === 0 || strcasecmp($identity, $cfg['email'] ?? '') === 0);
        $validPass = password_verify($password, $cfg['password_hash'] ?? '');

        if ($validUser && $validPass) {
            $cfg['failed_attempts'] = 0;
            $cfg['locked_until'] = 0;
            save_admin_config($cfg);

            session_regenerate_id(true);
            $_SESSION['admin_authenticated'] = true;
            $_SESSION['admin_user'] = $cfg['username'] ?? 'admin';

            if ($remember) {
                setcookie(session_name(), session_id(), time() + 60 * 60 * 24 * 14, '/', '', false, true);
            }

            header('Location: dashboard.php');
            exit;
        } else {
            $cfg['failed_attempts'] = ($cfg['failed_attempts'] ?? 0) + 1;
            if ($cfg['failed_attempts'] >= MAX_LOGIN_ATTEMPTS) {
                $cfg['locked_until'] = $now + LOCKOUT_SECONDS;
                $error = 'Too many failed attempts. Sign-in is locked for 5 minutes.';
            } else {
                $remaining = MAX_LOGIN_ATTEMPTS - $cfg['failed_attempts'];
                $error = "Invalid credentials. {$remaining} attempt(s) remaining.";
            }
            save_admin_config($cfg);
        }
    }
}

$portfolio = load_portfolio_data();
$profileName = $portfolio['profile']['name'] ?? 'Daniel Cabanas';
$portrait = '../' . ($portfolio['profile']['portrait'] ?? 'images/optimized/pf.jpg');
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Portfolio Studio — Sign In</title>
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
        input:focus-visible, button:focus-visible, a:focus-visible {
            outline: 2px solid #FF7A00;
            outline-offset: 2px;
        }
    </style>
</head>
<body class="min-h-screen antialiased selection:bg-[#FF7A00] selection:text-[#0A0A0C]">
    <div class="min-h-screen grid grid-cols-1 lg:grid-cols-12">

        <!-- Left Editorial Showcase Panel (6 cols) -->
        <aside class="lg:col-span-6 bg-surface-card p-8 sm:p-12 lg:p-16 flex flex-col justify-between gap-12">
            <!-- Top Brand -->
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-surface-low flex items-center justify-center p-1.5">
                    <img src="../images/optimized/My_Logo.png" alt="Logo" class="w-full h-full object-contain">
                </div>
                <span class="text-base font-bold tracking-tight text-on-surface">Portfolio Studio</span>
            </div>

            <!-- Middle Copy + Features -->
            <div class="max-w-lg flex flex-col gap-6">
                <span class="text-xs font-semibold uppercase tracking-wider text-accent-text">Content Manager</span>
                <h1 class="text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.1] text-on-surface text-balance">
                    Keep your portfolio fresh and up to date.
                </h1>
                <p class="text-base text-on-surface-variant leading-relaxed text-pretty">
                    Update your projects, skills, services, experience, certifications, and achievements in one place. Changes go live on your site instantly.
                </p>

                <ul class="flex flex-col gap-3.5 pt-2">
                    <li class="flex items-center gap-3.5">
                        <span class="w-9 h-9 rounded-full bg-surface-low text-accent-text flex items-center justify-center shrink-0">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                        </span>
                        <span class="text-sm font-medium text-on-surface">Showcase projects with custom covers &amp; galleries</span>
                    </li>
                    <li class="flex items-center gap-3.5">
                        <span class="w-9 h-9 rounded-full bg-surface-low text-accent-text flex items-center justify-center shrink-0">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/></svg>
                        </span>
                        <span class="text-sm font-medium text-on-surface">Manage services, experience, certifications &amp; awards</span>
                    </li>
                    <li class="flex items-center gap-3.5">
                        <span class="w-9 h-9 rounded-full bg-surface-low text-accent-text flex items-center justify-center shrink-0">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                        </span>
                        <span class="text-sm font-medium text-on-surface">Protected sign-in with lockout on repeated failures</span>
                    </li>
                </ul>
            </div>

            <!-- Bottom Copyright -->
            <p class="text-xs text-on-surface-variant tabular-nums">&copy; 2026 <?= h($profileName) ?></p>
        </aside>

        <!-- Right Sign-In Panel (6 cols) -->
        <main class="lg:col-span-6 bg-surface p-8 sm:p-12 lg:p-16 flex flex-col justify-center relative">
            <!-- Theme Toggle -->
            <button id="theme-toggle" type="button" aria-label="Toggle theme" class="btn-tactile absolute top-6 right-6 w-10 h-10 rounded-full bg-surface-card hover:bg-surface-mid text-on-surface flex items-center justify-center">
                <svg class="w-4 h-4 dark:hidden" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
                <svg class="w-4 h-4 hidden dark:block" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path stroke-linecap="round" stroke-linejoin="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>
            </button>

            <div class="w-full max-w-md mx-auto flex flex-col gap-7">
                <!-- Admin Profile Identity -->
                <div class="flex items-center gap-3.5">
                    <img src="<?= h($portrait) ?>" alt="<?= h($profileName) ?>" class="w-11 h-11 rounded-full object-cover bg-surface-low">
                    <div>
                        <div class="text-xs font-medium text-on-surface-variant">Admin dashboard</div>
                        <div class="text-sm font-bold text-on-surface"><?= h($profileName) ?></div>
                    </div>
                </div>

                <div>
                    <h2 class="text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">Welcome back</h2>
                    <p class="text-sm text-on-surface-variant mt-1">Sign in to manage your portfolio.</p>
                </div>

                <?php if ($notice): ?>
                    <div class="rounded-DEFAULT bg-surface-card px-4 py-3 text-sm font-medium text-on-surface flex items-center gap-2.5">
                        <span class="w-2 h-2 rounded-full bg-accent shrink-0"></span>
                        <span><?= h($notice) ?></span>
                    </div>
                <?php endif; ?>

                <?php if ($error): ?>
                    <div class="rounded-DEFAULT bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400">
                        <?= h($error) ?>
                    </div>
                <?php endif; ?>

                <form method="POST" action="login.php" class="flex flex-col gap-5">
                    <input type="hidden" name="csrf_token" value="<?= h(csrf_token()) ?>">

                    <div class="flex flex-col gap-2">
                        <label for="identity" class="text-xs font-semibold text-on-surface-variant">Email or username</label>
                        <input id="identity" name="identity" type="text" required autocomplete="username"
                               placeholder="admin or cabanasdaniel395@gmail.com"
                               value="<?= h($_POST['identity'] ?? '') ?>"
                               class="w-full px-4 py-3.5 rounded-DEFAULT bg-surface-card text-sm text-on-surface placeholder:text-on-surface-variant/60 border-0">
                    </div>

                    <div class="flex flex-col gap-2">
                        <label for="password" class="text-xs font-semibold text-on-surface-variant">Password</label>
                        <div class="relative">
                            <input id="password" name="password" type="password" required autocomplete="current-password"
                                   placeholder="Enter your password"
                                   class="w-full px-4 py-3.5 pr-11 rounded-DEFAULT bg-surface-card text-sm text-on-surface placeholder:text-on-surface-variant/60 border-0">
                            <button type="button" id="toggle-pw" aria-label="Show password" class="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-on-surface-variant hover:text-on-surface">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                            </button>
                        </div>
                    </div>

                    <label class="inline-flex items-center gap-2.5 text-sm text-on-surface-variant cursor-pointer select-none">
                        <input type="checkbox" name="remember" value="1" class="w-4 h-4 rounded accent-[#FF7A00]">
                        <span>Keep me signed in</span>
                    </label>

                    <button type="submit" class="btn-tactile w-full py-3.5 px-6 rounded-full bg-accent text-[#0A0A0C] text-sm font-semibold flex items-center justify-center gap-2">
                        <span>Sign in</span>
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                    </button>
                </form>

                <div class="flex flex-col gap-3 pt-2">
                    <a href="../index.html" class="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors">
                        <span>&larr; Back to portfolio</span>
                    </a>
                    <p class="text-xs text-on-surface-variant">
                        Default login: <code class="font-semibold text-on-surface">admin</code> / <code class="font-semibold text-on-surface">admin123</code> (change it inside Security settings).
                    </p>
                </div>
            </div>
        </main>
    </div>

    <script>
        document.getElementById('theme-toggle').addEventListener('click', () => {
            const isDark = document.documentElement.classList.toggle('dark');
            try { localStorage.setItem('portfolio-theme', isDark ? 'dark' : 'light'); } catch (e) {}
        });
        const pwInput = document.getElementById('password');
        document.getElementById('toggle-pw').addEventListener('click', () => {
            pwInput.type = pwInput.type === 'password' ? 'text' : 'password';
        });
    </script>
</body>
</html>
