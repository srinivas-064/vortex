const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const ejs = require('ejs');
const path = require('path');
const userRoutes = require('./routes/user');
const blogRoutes = require('./routes/blog');
const confessionRoutes = require('./routes/confession');
const societyUpdateRoutes = require('./routes/societyUpdate');
const uploadRoutes = require('./routes/upload');
const friendRoutes = require('./routes/friend');
const chatRoutes = require('./routes/chat');
const cookieParser = require("cookie-parser");
const initSocket = require('./socket/socket');
const { createOriginChecker } = require("./utils/originMatcher");
const compressJson = require("./middlewears/compressJson");
const app = express();
const port = process.env.PORT || 3000;

// Connect to MongoDB
const connectToDatabase = require('./connections/connection');
connectToDatabase();


// CORS configuration to allow credentials
const cors = require("cors");
const rawAllowedOrigins =
  process.env.FRONTEND_URLS ||
  process.env.FRONTEND_URL ||
  ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175"];
const isAllowedOrigin = createOriginChecker(rawAllowedOrigins);
app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true, // ALLOW COOKIES
  })
);

// Middleware to parse JSON bodies (allow base64 images)
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(compressJson({ threshold: 1024 }));
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', __dirname + '/views');
app.use(cookieParser());

// Initialize Socket.io
const server = require('http').createServer(app);

initSocket(server);


// Use user routes
app.use('/api/users', userRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/confessions', confessionRoutes);
app.use('/api/society-updates', societyUpdateRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/chats', chatRoutes);


app.get('/', (req, res) => {
  res.render('home', { title: 'Chat Application' });
});

server.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
