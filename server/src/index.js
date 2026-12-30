import { createApp } from './app.js';

const port = process.env.PORT || 4300;
createApp().listen(port, (error) => {
  if (error) throw error;
  console.log(`FlakeHunter is running on http://localhost:${port}`);
});
