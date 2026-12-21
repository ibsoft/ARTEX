# Evidence, cross-check and verification workflow quick reference (rea translation)

> Translated and condensed from the `reverse-engineer-anything` skill of morluto/rea (MIT License),
> `references/evidence-workflows.md` (upstream commit eac728f39d5daa45654ba29363b13fe45a383973);
> the rea Evidence ledger concept has been mapped to the platform fact/evidence system. The source mirror is in `references/upstream/`.

## 0. Ledger concept mapping

| rea concept | Platform equivalent |
|---|---|
| Evidence record (with evidence_id) | the `save_evidence` archived file + the `record_fact` fact row (cross-linked: the fact carries the evidence path/hash) |
| retained-evidence reference | reference the existing fact/evidence, do not copy large chunks of content into a new intent |
| parent_evidence_id | a summary-type conclusion points to the complete evidence file (the fact states the source evidence clearly) |
| Unknown ledger | a negative/unknown conclusion as a fact (a one-sentence negative conclusion in `record_fact`, with the boundary noted) |
| Evidence bundle export/import | the evidence directory inside the task runDir + registration with `save_evidence`; reuse the same task directory across intents |
| finding ledger | the verification ledger of the `rea-vuln-verification` SKILL.md (the list of items to verify) |

## 1. Evidence reference discipline

- **Reference, do not copy**: a later verification references the ID and the hash of the earlier fact/evidence, it does not paste large chunks of raw output
  back into a new intent; a reference preserves the identity/scope/limitations/unknowns of the source, it does not turn an incomplete fact into a complete one.
- **Domain roles are not interchangeable**: a native disassembly dossier cannot replace a managed bytecode observation, and a Web capture cannot replace
  a process capture — each domain's evidence is used for its own domain.
- **A summary page references the parent evidence**: a conclusion taken from a summary/paged view must hang the complete source (the parent evidence) when it is referenced,
  hanging only the view ID loses the context.
- **Do not re-run what already exists**: an existing record is referenced directly; do not re-run the same analysis just to "move the record".

## 2. Summary first and paging (handling large results)

- For a large list (function table/string table/member list), ask for the `summary` (counts + selected rows) first, then take the pages as the question requires;
- Paging through everything ≠ a complete discovery: `coverage.next_offset` is only chased as far as the question needs;
  "exhausting the pages" does not mean "the whole program has been discovered", state it in the coverage declaration;
- The client truncated a successful result → treat it as a preview, reference the parent evidence to get the complete record, do not parse the truncated JSON as the canon.

## 3. Cross-check verification (comparison)

- **Version/sample cross-check**: take the evidence of the same function/same path from both sides and compare it line by line/byte by byte;
  the pairing relies on an explicit basis (the unique function name + the complete bytes), not on automatic name guessing;
- **Static ↔ runtime cross-check**: an explicit mapping table (static item → runtime capture); co-variation does not prove causation;
- **Process capture cross-check**: timing differences (scheduling/observer delay) are not behavior differences, only explicit trace events count;
- **Not paired ≠ added/removed**: an item that appears on one side does not prove that the other side deleted it.

## 4. Wrap-up checklist (self-check at the end of every verification)

1. Does every conclusion carry one of the three kinds **observation / inference / unknown**?
2. Does every inference hang on the observation evidence that supports it (ID/hash)?
3. Are the limitations written down (truncation, a miss, a change of identity, an unconfirmed cleanup)?
4. Are the unverified items written down ("not verified + reason", no fudging)?
5. Is the evidence that has to be reused across sessions exported/registered?

## 5. Minimal principles of verification

- Whatever can be recomputed must be recomputed (implement the algorithm yourself once, compare the input and the output);
- Whatever can actually be called must actually be called (hit the real API with the secret, hit the real request with the API);
- Prove only up to the impact level (the level definitions are in `pentest-verification`), do not write a complete exploit chain;
- A difference is a fact list, a motive is an inference — write the two separately.
