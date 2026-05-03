const express = require('express');
const ctrl = require('../controllers/eventController');

const router = express.Router();

router.get('/', ctrl.listEvents);
router.get('/featured', ctrl.featuredEvents);
router.get('/meta', ctrl.getMeta);
router.get('/stats', ctrl.getStats);
router.get('/:id', ctrl.getEvent);

module.exports = router;
