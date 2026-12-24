const db = require('../config/db');

// The schema creates the only row
const getSettings = () => db.one('select * from settings');

module.exports = { getSettings };
