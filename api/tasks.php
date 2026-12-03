<?php
// api/tasks.php - API des tâches : lire, ajouter, modifier, changer le statut, supprimer.
// Les tâches sont enregistrées uniquement dans storage/tasks.json (aucune base de données).

const TASKS_FILE = __DIR__ . '/../storage/tasks.json';

// Envoie une réponse JSON puis arrête le script
function reply($data, $code = 200)
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// Envoie une erreur au format convenu : {"error": "message"}
function fail($message, $code)
{
    reply(['error' => $message], $code);
}

// Lit le JSON envoyé par le navigateur
function readBody()
{
    $data = json_decode(file_get_contents('php://input'), true);
    if (!is_array($data)) {
        fail('JSON invalide.', 400);
    }
    return $data;
}

// ----- Validation -----
function checkTitle($data)
{
    $title = isset($data['title']) && is_string($data['title']) ? trim($data['title']) : '';
    if ($title === '') {
        fail('Le titre est obligatoire.', 400);
    }
    if (mb_strlen($title) > 100) {
        fail('Le titre ne doit pas dépasser 100 caractères.', 400);
    }
    return $title;
}

function checkDescription($data)
{
    $description = isset($data['description']) && is_string($data['description'])
        ? trim($data['description'])
        : '';
    if (mb_strlen($description) > 500) {
        fail('La description ne doit pas dépasser 500 caractères.', 400);
    }
    return $description;
}

function checkStatus($data)
{
    $status = $data['status'] ?? '';
    if ($status !== 'pending' && $status !== 'completed') {
        fail('Statut invalide (pending ou completed).', 400);
    }
    return $status;
}

// Écrit la liste dans le fichier JSON, puis libère le verrou
function saveTasks($handle, $tasks)
{
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, json_encode($tasks, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    fflush($handle);
    flock($handle, LOCK_UN);
}

// ----- Début du traitement -----
$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) && is_string($_GET['id']) ? $_GET['id'] : '';

if (!in_array($method, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], true)) {
    header('Allow: GET, POST, PUT, PATCH, DELETE');
    fail('Méthode non autorisée.', 405);
}

// Ouverture du fichier avec un verrou : une seule écriture à la fois
$handle = fopen(TASKS_FILE, 'c+');
if (!$handle) {
    fail('Stockage inaccessible.', 500);
}
flock($handle, $method === 'GET' ? LOCK_SH : LOCK_EX);

$content = stream_get_contents($handle);
$tasks = $content === '' ? [] : json_decode($content, true);
if (!is_array($tasks)) {
    fail('Fichier de stockage invalide.', 500);
}

// GET : lister
if ($method === 'GET') {
    reply($tasks);
}

// POST : ajouter
if ($method === 'POST') {
    $data = readBody();
    $now = date('c');
    $task = [
        'id' => bin2hex(random_bytes(8)),
        'title' => checkTitle($data),
        'description' => checkDescription($data),
        'status' => 'pending',
        'created_at' => $now,
        'updated_at' => $now,
    ];
    $tasks[] = $task;
    saveTasks($handle, $tasks);
    reply($task, 201);
}

// PUT, PATCH, DELETE : on cherche la tâche avec son id
if ($id === '') {
    fail('Identifiant manquant.', 400);
}

$index = null;
foreach ($tasks as $i => $task) {
    if ($task['id'] === $id) {
        $index = $i;
        break;
    }
}
if ($index === null) {
    fail('Tâche introuvable.', 404);
}

// DELETE : supprimer
if ($method === 'DELETE') {
    array_splice($tasks, $index, 1);
    saveTasks($handle, $tasks);
    reply(['message' => 'Tâche supprimée.']);
}

// PUT : modifier le titre et la description
// PATCH : changer le statut
$data = readBody();
if ($method === 'PUT') {
    $tasks[$index]['title'] = checkTitle($data);
    $tasks[$index]['description'] = checkDescription($data);
} else {
    $tasks[$index]['status'] = checkStatus($data);
}
$tasks[$index]['updated_at'] = date('c');

saveTasks($handle, $tasks);
reply($tasks[$index]);