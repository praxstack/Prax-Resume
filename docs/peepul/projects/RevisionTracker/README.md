# RevisionTracker

Move a task to Done to schedule a review tomorrow. Each completed review schedules the next one seven days later, then thirty days later. See [the scheduler](app.js#L355-L422).

This public source edition omits deployment history and account configuration. To run locally, copy env.example.js to env.js, configure your own Firebase project with Google sign-in and Firestore, set up per-user access rules, then run npm install and npm run dev. No live account is bundled.
