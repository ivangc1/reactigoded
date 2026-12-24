#!/usr/bin/env node
import process from "node:process";
import { run } from "./command.ts";

try {
  run(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`✖ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
