import express from 'express';

const router = express.Router();

let isMemoryDb = false;
let db = null; // Google Cloud Firestore instance

// Memory DB Fallback Database
let memoryTasks = [
  {
    _id: '1',
    title: '🔥 Complete Chemistry Lab Report',
    quadrant: 'urgent-important',
    due: 'in 2 hours',
    completed: false,
    aiAnalyzed: true,
    subtasks: [
      { title: 'Outline materials and setup steps', duration: 10 },
      { title: 'Draft the data analysis and graphs', duration: 25 },
      { title: 'Write the conclusion and formatting checklist', duration: 15 }
    ],
    starterAction: 'Template layout: Intro, Methods, Results, Discussion. Open Google Docs and label sections.',
    resources: [{ title: 'Chemistry Lab Template', link: 'https://docs.google.com' }]
  },
  {
    _id: '2',
    title: '📅 Prep project roadmap presentation',
    quadrant: 'important-noturgent',
    due: 'by Friday 5 PM',
    completed: false,
    aiAnalyzed: false,
    subtasks: [],
    starterAction: '',
    resources: []
  },
  {
    _id: '3',
    title: '⚡ Delegate feedback gathering to team',
    quadrant: 'urgent-notimportant',
    due: 'today',
    completed: false,
    aiAnalyzed: false,
    subtasks: [],
    starterAction: '',
    resources: []
  },
  {
    _id: '4',
    title: '🗑️ Clear old spam & archive messages',
    quadrant: 'delegate-eliminate',
    due: 'weekly',
    completed: true,
    aiAnalyzed: false,
    subtasks: [],
    starterAction: '',
    resources: []
  }
];

export const setMemoryDbMode = (mode) => {
  isMemoryDb = mode;
};

export const setFirestoreDb = (firestoreInstance) => {
  db = firestoreInstance;
  isMemoryDb = false;
};

// GET all tasks
router.get('/', async (req, res) => {
  try {
    if (isMemoryDb || !db) {
      return res.json(memoryTasks);
    }

    const snapshot = await db.collection('tasks').get();
    const tasks = [];
    snapshot.forEach((doc) => {
      tasks.push({ _id: doc.id, ...doc.data() });
    });

    // Sort tasks in memory to prevent indexing requirements in GCP Firestore console
    tasks.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create task
router.post('/', async (req, res) => {
  try {
    const { title, quadrant, due } = req.body;
    const newTaskData = {
      title,
      quadrant: quadrant || 'urgent-important',
      due: due || '',
      completed: false,
      aiAnalyzed: false,
      subtasks: [],
      starterAction: '',
      resources: [],
      createdAt: new Date().toISOString()
    };

    if (isMemoryDb || !db) {
      const newTask = {
        _id: Date.now().toString(),
        ...newTaskData
      };
      memoryTasks.unshift(newTask);
      return res.status(201).json(newTask);
    }

    const docRef = await db.collection('tasks').add(newTaskData);
    res.status(201).json({ _id: docRef.id, ...newTaskData });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update task
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (isMemoryDb || !db) {
      const taskIndex = memoryTasks.findIndex((t) => t._id === id);
      if (taskIndex === -1) return res.status(404).json({ error: 'Task not found' });

      memoryTasks[taskIndex] = {
        ...memoryTasks[taskIndex],
        ...req.body
      };
      return res.json(memoryTasks[taskIndex]);
    }

    const docRef = db.collection('tasks').doc(id);
    const docSnapshot = await docRef.get();
    if (!docSnapshot.exists) {
      return res.status(404).json({ error: 'Task not found' });
    }

    await docRef.update(req.body);
    const updatedSnapshot = await docRef.get();
    res.json({ _id: id, ...updatedSnapshot.data() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE task
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (isMemoryDb || !db) {
      const taskIndex = memoryTasks.findIndex((t) => t._id === id);
      if (taskIndex === -1) return res.status(404).json({ error: 'Task not found' });

      memoryTasks.splice(taskIndex, 1);
      return res.json({ message: 'Task deleted successfully' });
    }

    const docRef = db.collection('tasks').doc(id);
    const docSnapshot = await docRef.get();
    if (!docSnapshot.exists) {
      return res.status(404).json({ error: 'Task not found' });
    }

    await docRef.delete();
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
