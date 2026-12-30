# VoyageX · Travel Planner

Compare flight, train and bus options for the same route, choose a seat and walk through checkout. For trips you have already booked, **Trip Docs** can summarize an itinerary and answer questions about the uploaded file through Gemini.

The booking flow is a **simulation**. The app generates fares and availability locally. It does not reserve tickets, charge a payment method or send confirmations to a carrier. You can try the full booking demo without an API key.

## Run locally

Use Node.js and Bun. The commands below were checked with Node.js 24 and Bun 1.5. Run them from the repository root.

```sh
git clone https://github.com/sujanpatel-ks/Travel-Planner.git
cd Travel-Planner
bun install --frozen-lockfile
bun run dev
```

Open [localhost:3000](http://localhost:3000). Express serves both the API and the Vite development app. Set `PORT` before starting if 3000 is busy. The page loads Tailwind styles from a CDN, so styling needs an internet connection.

## Try a trip from Bengaluru to Chennai

1. Keep **All** selected, enter **Bengaluru** and **Chennai**, choose a future date and search for one passenger.
2. Compare the options and select **Book Now**. Prices and departure times vary between searches.
3. Use fictional details such as `Demo Passenger`, `24`, `test@example.com` and `0000000000`. Select **Continue**.
4. Choose seat **1A**, continue to payment and select **Pay** with the payment fields empty. Look for **Booking Confirmed!**

You can complete this flow as a guest. Demo sign-in stores the profile, saved searches and bookings in the current browser’s local storage. Use sample data and clear site data to reset the demo.

## Explore Trip Docs

Open [Trip Docs](http://localhost:3000/#/documents) to see the upload interface. Analysis requires a server-side `GEMINI_API_KEY` and access to the model configured in [server/gemini.ts](server/gemini.ts). Set the key in the server process environment before starting the app. Keep it out of client code and version control.

Use a synthetic itinerary for testing. The server accepts PDF, DOCX, XLSX and PPTX files up to 25 MiB. Analysis and follow-up questions send document content to Gemini. For example, include a departure time in a sample itinerary, ask “When does the train leave?” and compare the answer with the file.

## How it works

| Flow | Source |
| --- | --- |
| Search and compare options | [Search controls](components/SearchComponents.tsx) and [generated transport options](services/api.ts) |
| Collect passenger details, calculate the fare and select seats | [Booking flow](components/BookingFlow.tsx) |
| Save bookings and display trip history | [Application state](App.tsx) and [dashboard](components/Dashboard.tsx) |
| Upload a document and ask questions | [Trip Docs interface](components/DocumentAnalyzer.tsx) and [Express routes](server.ts) |

## Verify a checkout

```sh
bun run tsc --noEmit
bun run build
```

The build writes the browser bundle to `dist/`. Use the Express development server for the API checks below. A static preview alone only serves the frontend.

| Request | Expected result without a provider key |
| --- | --- |
| `GET /api/health` | HTTP 200 and `{"ok":true}` |
| `POST /api/documents/analyze` without a file | HTTP 400 and a missing-document message |
| `POST /api/documents/ask` without a file | HTTP 400 and a missing-document message |

These checks cover server startup and request validation. A successful model response requires a separate test with a configured provider.
