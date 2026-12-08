# Dream Synthetic Data Generator

**🌐 Live demo: [dream-synthetic-data-generator.vercel.app](https://dream-synthetic-data-generator.vercel.app)**

A web app that generates synthetic tabular datasets for testing and teaching machine learning models. Describe the features you want, choose how each is distributed, and download the dataset as CSV or JSON.

![Dream Synthetic Data Generator](docs/screenshot.png)

## Features

- **Distributions:** Gaussian (normal), uniform, exponential and linear. Set one default for the whole dataset, or give any feature its own distribution
- **Numeric or categorical features:** give a range or a mean and standard deviation, or a list of string categories
- **Target column:** prediction (regression) or classification targets, with a linearity ratio that controls how strongly the target follows the features
- **Start from your own data:** upload a CSV and its numeric columns are filled in as features, with their ranges, means and standard deviations
- **Preview:** see the first rows in the browser as soon as the dataset is generated
- **Export:** download as CSV or JSON
- **Optional saving to MongoDB:** skipped when no database is configured, so the app runs with no setup

## Tech stack

Next.js 16 · React 19 · Tailwind CSS · MongoDB (optional)

## Run it locally

```bash
npm install
npm run dev        # http://localhost:3000
```

To save generated datasets, set `MONGOURL` in a `.env.local` file. Without it, the app still generates and downloads data.

## How it works

Generation runs inside the app in [`lib/generator.js`](lib/generator.js), so no external service is needed.
