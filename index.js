import express from 'express';
import cors from 'cors';
import authRoutes from './Routes/Auth.js'
import friendRoutes from './Routes/Friends.js'
import goalRoutes from './Routes/Goals.js'
import statsRoutes from './Routes/Stats.js'
import uSettingsRoutes from './Routes/UserSettings.js'
import visibilityRoutes from './Routes/Visible.js'
import wrongRoutes from './Routes/Wrong.js'
import contentRoutes from './Routes/Content.js'
import notifRoutes from './Routes/notifs.js'


const app = express();
app.use(cors({
    origin: ['https://marg1nal.netlify.app', 'http://localhost:5173'],
    credentials: true
}));
app.use(express.json());

app.use('/test', (req, res) => {
    console.log('HIT /test')
    res.json({message: 'code works!'})
})
app.use('/auth', authRoutes);
app.use('/friend', friendRoutes);
app.use('/goals', goalRoutes)
app.use('/stats', statsRoutes);
app.use('/uSettings', uSettingsRoutes);
app.use('/visible', visibilityRoutes);
app.use('/wrong', wrongRoutes);
app.use('/content', contentRoutes);
app.use('/notifs', notifRoutes);

app.listen(3000, () => console.log('Server running on port 3000'))