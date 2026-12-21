---
name: smart-contract-audit
description: "Invoke this skill when the target contains Solidity/smart contracts, Web3 DApps or systems related to on-chain assets — common contract vulnerabilities (reentrancy/oracle/permissions/signature), audit tooling (slither/mythril), on-chain verification and impact determination."
tags:
  cwe: [CWE-682, CWE-367, CWE-284, CWE-347]
  attack: [T1195]
  class: [blockchain, solidity, smart-contract, web3]
---

# Smart contract audit quick reference

## High-frequency vulnerabilities

| Vulnerability | Characteristics | Verification |
|---|---|---|
| Reentrancy | Transfer first, state updated later; external call without a lock | Build an attack contract, reproduce on a local fork of mainnet |
| Missing access control | `onlyOwner` omitted, `initialize` callable repeatedly | Call the restricted function directly and see whether it succeeds |
| Oracle manipulation | Spot price used for collateral pricing | Flash loan manipulating the price path, path derivation / local reproduction |
| Signature replay | No nonce / chain ID / contract address | Use the same signature twice |
| Unauthorized transfer | `transferFrom` without an allowance check | Local reproduction |
| Integer issues | SafeMath not used (old Solidity), precision loss | Boundary value testing |
| Predictable randomness | `block.timestamp/blockhash` used as randomness | Local reproduction |
| delegatecall | Proxy pattern storage layout collision / arbitrary address | Storage slot comparison |

## Toolchain

- `slither .` (static, fast): reentrancy-eth, arbitrary-send, controlled-delegatecall;
- `mythril analyze` (symbolic execution, slow);
- `forge test` (local fork reproduction, most trustworthy);
- Decompile on-chain contracts: etherscan source → when there is no source, `heimdall`/`panoramix`.

## On-chain verification (read-only)

- Read contracts: `cast call <addr> "balanceOf(address)(uint256)" <user>`;
- Events and transactions: `cast logs`/browser;
- Reading on-chain data without authorization is not a vulnerability (the chain is public by design); focus on **contract business logic that anyone can abuse**.

## DApp / Web3 frontend

- Hardcoded private key/mnemonic (frontend bundle) — write a fact immediately;
- RPC endpoint without authorization / arbitrary `eth_sendRawTransaction`;
- Signature phishing (`eth_sign` of an arbitrary message), `permit` authorization abuse;
- The contract address called by the frontend does not match the audited target (proxy upgrade).

## Boundaries

- Verify only on a testnet or a local fork; mainnet is read-only calls only;
- Do not send any transaction that would transfer assets;
- Write the reproduction script and the transaction hash into the evidence.
