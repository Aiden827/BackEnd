import express from 'express';
import cors from 'cors';
import authRoutes from './Routes/Auth.js'
import friendRoutes from './Routes/Friends.js'
import goalRoutes from './Routes/Goals.js'
import statsRoutes from './Routes/Stats.js'
import uSettingsRoutes from './Routes/UserSettings.js'
import visibilityRoutes from './Routes/Visibility.js'
import wrongRoutes from './Routes/Wrong.js'


const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.use(authRoutes);
app.use(friendRoutes);
app.use(statsRoutes);
app.use(uSettingsRoutes);
app.use(visibilityRoutes);
app.use(wrongRoutes);

app.listen(3000, () => console.log('Server running on port 3000'))