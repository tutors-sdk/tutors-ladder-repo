#!/usr/bin/env node
import { runTutors } from "./tutors.mjs";

process.exitCode = await runTutors(process.argv.slice(2));
