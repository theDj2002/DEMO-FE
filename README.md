# RideEasy Frontend (CRA + CRACO)

A complete futuristic frontend for **RideEasy Bike Rental Service** focused on **Bhubaneswar, Odisha** as the only active city.

## Stack
- Create React App
- CRACO config override
- Plain React hooks + custom CSS (no UI library)

## Features Delivered
- Glassmorphism dark-teal UI with responsive navbar and mobile drawer
- Hero, Fleet, Search/Filter, How-it-works, Features, Testimonials, Location, FAQ, Footer
- Login/Register modals with localStorage auth state
- Admin auto-detection if login email includes `admin`
- Customer booking flow: multi-step booking + payment demo + cancel + extend
- API integration + graceful fallback to local mock bikes
- Toasts, skeleton loading, smooth scrolling, fade-in animation, ESC/outside modal close

## Run
```bash
npm install
npm start
```

## Build
```bash
npm run build
```

## Downloadable ZIP
```bash
zip -r rideeasy-frontend.zip . -x "node_modules/*" "build/*" ".git/*"
```

## Demo Login
- Admin example: `admin@rideeasy.in` (any password)
- Customer example: `user@rideeasy.in` (any password)
