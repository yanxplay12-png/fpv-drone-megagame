FPV Site Strike - putting it online

1. Unzip this folder.
2. Make a free account at github.com. Create a new repository (the "+" at the top, "New repository"),
   then use "uploading an existing file" and drag in ALL the files from this folder. Press "Commit changes".
3. Make a free account at render.com and sign in with GitHub.
4. Press "+ New", then "Web Service", and connect the repository you just made.
5. Fill in:
      Build Command:  npm install
      Start Command:  npm start
      Compute / plan: Free
   Press "Deploy" and wait until it says Live.
6. Open the address ending in .onrender.com that Render shows you.
7. Press Rooms, type a room name, press Join room. Send the link shown there to your friends.

Notes
- On the free plan the site goes to sleep after 15 minutes without visitors.
  The next visit takes about a minute to load.
- Anyone who knows or guesses a room name can join it, so pick an unusual one.

To try it on your own computer first: install Node.js, open this folder in a terminal,
run "npm install" then "npm start", and open http://localhost:3000
