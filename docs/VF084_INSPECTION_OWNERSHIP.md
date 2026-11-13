# VF-084 inspection request ownership

Baseline: `148f5a773b00c5bb88bbf491c140c7edec92f3b5` (VF-083).
The combat oracle remains `aeb706cfe7e7d76f2c8e523bd017262df9c926ba`.
Verification is in progress. This is a viewer correctness change with no
simulation, balance, physics, save-format or performance-qualification claim.

The preceding bridge tracked pending inspection work in a set of ship IDs.
Changing worlds cleared cached details but left that set populated. A new ship
with the same ID could remain blocked behind an old request. Clearing the set
alone was insufficient: the old promise's cleanup could remove a newer request
for that ID, and an old rejection could pause the current battle. Cached details
also used physical tick alone, missing changes from commands while paused.

The bridge now binds inspection state to the host and world revision, gives
each request a unique cleanup token, and tags cached reports with the actual
published frame. A superseded reply cannot replace current details or remove
current pending work. Superseded errors are ignored; current errors retain the
existing error path. A new publication refreshes a selected inspector even if
the simulation tick has not advanced. Closed and deactivated hosts release the
cached reports and owner reference.

Only requested inspector details are fetched. Normal frame publication does not
build complete reports for every actor. Reports contain real acknowledged host
results; no simulation progress or resource value is synthesized.

The shipping-bridge regression reproduces the original world-change failure
against the exact baseline and checks delayed fulfillment/rejection, replacement
owners, repeated revisions, cleanup and paused publication. Browser coverage
uses actual worker and fallback hosts, an acknowledged paused reactor SCRAM,
and deliberate delivery delays after the real host has produced an inspection.
Final suite and lifecycle evidence will be recorded before merge.

The ownership/lifetime approach follows the existing
[Comlink/GitHub research](VF075_ENGINE_RESEARCH.md) and the explicit publication
ownership documented in [VF-083](VF083_PUBLICATION_OWNERSHIP.md).
The replacement transport, strict internal core migration, further measured
simulation/render optimization and named hardware qualification remain open.
