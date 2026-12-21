#!/usr/bin/env node
/**
 * The fake Reqcoon of a failure.
 *
 * It answers nothing: every command fails, so the step that called it has to refuse and
 * write the line that names the refusal.
 */

process.stderr.write("the fake Reqcoon of the failure answers with an error\n")
process.exit(3)
