# Progree Mini Store (JWT E-Commerce Sandbox)

This mini online store was built for Task 4 of the Progree Full Stack Development internship. Users can register, log in with a JSON Web Token (JWT), keep items in their cart after refreshing, pay with a test card in a local sandbox, and see product stock drop in SQLite.

## What It Does
* Saves new user passwords safely using `bcryptjs` hashing (10 salt rounds).
* Gives logged-in users a JWT token (valid for 2 hours) required for checkout.
* Stores the shopping cart in browser `localStorage` so items stay after refresh.
* Runs a local sandbox checkout that checks stock, creates a test payment ID (`pi_sandbox_<timestamp>`), records the order, and lowers stock counts in SQLite.
* Loads four starter items automatically when the database starts empty: Wireless Mouse ($25.00), Mechanical Keyboard ($65.00), USB-C Hub ($30.00), and Laptop Stand ($40.00).

## Tools Used
* Backend: Node.js, Express, CORS
* Login and security: `bcryptjs`, `jsonwebtoken`
* Database: SQLite (`sqlite3`), stored locally in `store.db`
* Frontend: HTML5, CSS3, JavaScript

## Main Files
* `server.js` (API, JWT auth, sandbox checkout, and SQLite tables)
* `public/index.html`, `public/style.css`, and `public/app.js` (store page, cart, and login UI)
* `package.json`, `package-lock.json`, and `.gitignore` (ignores `node_modules/` and `store.db`)

## How to Run It
1. Clone this repository with `git clone https://github.com/mskb2005/progree-ecommerce.git`
2. Go into the folder with `cd progree-ecommerce`
3. Install packages by running `npm install`
4. If npm blocks the `sqlite3` setup script, run `npm install-scripts approve sqlite3`
5. Start the server by running `node server.js`
6. Open `http://localhost:4000` in your browser.

## How to Test It
1. Enter an email and a password (at least 4 characters), then click Register first because the users table starts empty.
2. Add products to your cart and refresh the page to see that the cart stays saved.
3. Keep the default test card (`4242 4242 4242 4242`) or type any test number with 12 or more digits.
4. Click Pay & Checkout to see the order ID, test payment ID, and lower stock count.
5. Click Logout, then try Login with the same email and password.

## API Routes
| Method | Route | Login Needed | What It Does |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | No | Creates a user with a hashed password and sends a JWT |
| `POST` | `/api/auth/login` | No | Checks email and password and sends a JWT |
| `GET` | `/api/products` | No | Lists all products and current stock |
| `POST` | `/api/checkout` | Yes (Bearer JWT) | Checks stock and test card, reduces stock, and saves the order |

## Notes
* Checkout is a local sandbox test and does not connect to a real Stripe account.
* `JWT_SECRET` sits inside `server.js` for local testing. Move it to an environment variable before putting the site online.

## Author
* Muhammadh Shakeeb
* GitHub: https://github.com/mskb2005
* LinkedIn: https://www.linkedin.com/in/mskb2005