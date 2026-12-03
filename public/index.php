<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Gestion des Tâches</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header>
    <h1>Gestion des Tâches</h1>
  </header>

  <main>
    <p id="message" hidden></p>

    <section class="card">
      <h2 id="form-title">Nouvelle tâche</h2>
      <form id="task-form">
        <input type="hidden" id="task-id">

        <label for="task-title">Titre *</label>
        <input type="text" id="task-title" maxlength="100" required>

        <label for="task-description">Description</label>
        <textarea id="task-description" rows="3" maxlength="500"></textarea>

        <p>
          <button type="submit" id="task-submit" class="btn-primary">Ajouter</button>
          <button type="button" id="task-cancel" hidden>Annuler</button>
        </p>
      </form>
    </section>

    <div id="task-filters" class="filters">
      <button type="button" class="filter active" data-filter="all">Toutes</button>
      <button type="button" class="filter" data-filter="pending">En cours</button>
      <button type="button" class="filter" data-filter="completed">Terminées</button>
    </div>

    <div id="task-list"></div>
  </main>

  <script src="script.js"></script>
</body>
</html>