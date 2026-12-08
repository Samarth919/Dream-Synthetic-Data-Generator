import connectionToDatabase from "@/lib/mongoose";
import SyntheticData from "@/models/SyntheticData";
import { generateSyntheticData } from "@/lib/generator";
import { NextResponse } from "next/server";

// Saving to MongoDB is optional: it only happens when MONGOURL is set,
// and a failed save is logged without stopping the data generation.
async function saveConfig(data) {
  if (!process.env.MONGOURL) return "skipped (MONGOURL not set)";
  try {
    await connectionToDatabase();
    await new SyntheticData(data).save();
    return "saved";
  } catch (err) {
    console.error("Could not save config to MongoDB:", err.message);
    return "failed";
  }
}

export async function POST(request) {
  let data;
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!data) {
    return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  }

  let result;
  try {
    result = generateSyntheticData(data);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }

  const dbStatus = await saveConfig(data);
  console.log(`Generated ${result.rows.length} rows (${result.format}); database: ${dbStatus}`);

  return NextResponse.json(
    {
      syntheticFile: result.file,
      format: result.format,
      rows: result.rows.length,
      columns: result.columns,
      preview: result.rows.slice(0, 5),
      database: dbStatus,
    },
    { status: 201 }
  );
}
