const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('database.sqlite');

db.all("SELECT * FROM giveaways", (err, rows) => {
    if (err) {
        console.error(err);
    } else {
        console.log('--- GIVEAWAYS ---');
        console.log(JSON.stringify(rows, null, 2));
    }
    db.all("SELECT * FROM giveaway_entries", (err, rows) => {
        if (err) console.error(err);
        else {
            console.log('--- ENTRIES ---');
            console.log(rows.length);
        }
        db.close();
    });
});
