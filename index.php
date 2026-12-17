<?php
// Serves the built Vite React app from the project root so all relative paths
// (images/, videos/, models/, data/portfolio.json, admin/) resolve cleanly on WAMP.
$distHtml = __DIR__ . '/dist/index.html';
if (!file_exists($distHtml)) {
    http_response_code(503);
    echo 'Production build not found. Run "npm run build" in c:\wamp64\www\DMC-Portfolio-main.';
    exit;
}
$html = file_get_contents($distHtml);
// Rewrite Vite's ./assets/ references to ./dist/assets/
$html = str_replace(['"./assets/', "'./assets/"], ['"./dist/assets/', "'./dist/assets/"], $html);
header('Content-Type: text/html; charset=UTF-8');
echo $html;
