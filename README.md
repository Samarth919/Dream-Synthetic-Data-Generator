# Dream Synthetic Data Generator

A web app that generates synthetic tabular datasets for testing and teaching machine learning models. Describe the features you want, choose how each is distributed, and download the dataset as CSV or JSON.

## Features

- **Per-feature distributions:** gaussian/normal, uniform, exponential and linear
- **Numeric or categorical features:** give a range or a mean and standard deviation, or a list of string categories
- **Target column:** prediction (regression) or classification targets, with a linearity ratio that controls how strongly the target follows the features
- **Export:** download as CSV or JSON
- **Optional saving to MongoDB:** skipped when no database is configured, so the app runs with no setup

## Tech stack

Next.js 15 · React 19 · Tailwind CSS · MongoDB (optional)

## Run it locally

```bash
npm install
npm run dev        # http://localhost:3000
```

To save generated datasets, set `MONGOURL` in a `.env.local` file. Without it, the app still generates and downloads data.

## How it works

Generation runs inside the app in [`lib/generator.js`](lib/generator.js), so no external service is needed.

<!-- Optional: add a screenshot of the app here, e.g. ![screenshot](docs/screenshot.png) -->
