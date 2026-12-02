This project was built with the assistance of AI tools, which I used for planning, code generation, and review, while I made the final design decisions and verified that the code works.

**AI model used: Gemini 4 Hydrogen in Antigravity IDE.**

The first Prompt I Used was 
"Hey! I need your help building a small web app called a User Networking System. The core feature is something called "My Circle," where people can find each other and build connections.

Here's the idea. Someone signs up, sets up a simple profile, searches for other users, and adds the ones they want to their Circle. The twist is that connections are one-way. If I add you, that doesn't mean you've added me. It's more like following than friending. Each user also gets to decide how open they are: either "anyone can add me," or "ask me first."

**Tech stack**

Please use Next.js for the frontend and Node.js with Express for the backend, in plain JavaScript with no TypeScript. For the database, PostgreSQL is my first choice, but MongoDB is fine if you have a good reason. Use whatever UI library you like (Tailwind is great), and suggest a deployment setup at the end. Keep the frontend and backend as two separate projects, each with its own package.json, env example, and README, talking only through a REST API.

**What users should be able to do**

First, the basics. They can register, log in, edit a simple profile (name, bio, avatar, privacy setting), and search for other users by name or email. In the search results, I'd like to see at a glance how I'm already connected to each person.

Then the Circle itself:

- **Add someone to my Circle.** If they're open to anyone, the connection is active right away. If they require approval, it becomes a pending request.
- **Remove someone** I've added.
- **Circle Back**, meaning if someone added me, I can add them back. It creates my own separate connection and follows the same privacy rules.
- **Send and cancel requests.** I can withdraw one I've sent as long as it's still pending.
- **Accept or reject** requests that people have sent me.
- **See everything in clear lists:** people I've added, people who've added me, requests I've sent, and requests waiting on me. Show counts too, but only for active connections. Pending requests shouldn't inflate the numbers.

**Rules the backend must enforce**

I want these handled on the server, not just hidden in the UI:

- Adding someone never creates a reverse connection automatically.
- You can't add yourself.
- No duplicates, ever. Back this up with a database unique constraint, and handle the error gracefully.
- Removing my outgoing connection must not touch the connection the other person has with me.
- Only the receiver can accept or reject a request, and only the sender can cancel one.
- If someone changes their privacy setting while requests are pending, decide what should happen and document it.
- Use proper status codes (400, 401, 403, 404, 409) and a consistent error response shape.

**Frontend**

I'd like register and login pages, a Discover page with search and pagination where each user has a button that makes sense for the current state (Add, Pending, Cancel Request, Circle Back, Remove), a My Circle page with tabs for each list, and a settings page. Please include protected routes, loading and empty states, friendly error messages, and a layout that works on mobile.

**Nice-to-haves, if there's time**

- Block and unblock users. Blocking should remove any existing connections or requests between the two people and hide the blocker from the blocked user.
- An activity history that records things like added, removed, accepted, rejected, and blocked, shown as a timeline.
- Safe handling of simultaneous requests. If two identical requests arrive at once, only one connection gets created. Use transactions and the unique constraint, and include a small script that fires parallel requests to prove it works.

**How I'd like you to work**

Keep controllers thin and put the business logic in a service layer. Use environment variables for all secrets, validate and sanitize all input, hash passwords with bcrypt, and use JWT for auth. Add tests for the core business rules above.

Please start by walking me through your plan for the architecture and database design, then build the backend with tests, then the frontend, and finally any bonus features. If something is unclear, tell me what assumption you're making rather than quietly guessing.

At the end, I'd like the full source code, a database schema or migration file, a README with setup steps and your design decisions, and short deployment notes (something like Vercel for the frontend, Render or Railway for the backend, and Neon or Supabase for the database).

Thanks!"
The second prompt I used was "Great Work Now you Job Is To Build the landing page forapp, I want it to be very creative and engaging, and also mobile friendly,and also add the Profile Avatar can also be uploaded from the local Storage"

