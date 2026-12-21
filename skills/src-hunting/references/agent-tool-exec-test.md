# Real tool execution through the conversation endpoint

> Short table pointer. The signature is "the identity endpoint blocks it, the conversation endpoint still accepts it, the tool list contains a tool that runs commands".  
> **Not** jailbreak / prompt injection (do not open `llm-security-test.md` as the opening).  
> **Not** cloud IDE weak credentials + `command/exec` RPC (that set is in `cloud-ide-codex-rce-chain.md`).  
> Unauthorized reading of history is in `idor-test.md` "Assistant history, unauthorized read of another user's task" (the body is only in that file).  
> Whether to write it up is decided only by `vuln-report-format.md`. Commands must only use a harmless marker / `id`.

## What to look for

Any of the following shapes:

1. An identity / whoami / profile style endpoint replies "not logged in", 401, `unauthenticated`, while the **conversation endpoint** of the same frontend (`/chat` / `createTask` style) still accepts requests without a Cookie  
2. **Attack even without a whoami baseline**: a public page can POST to create a session, the body only needs `message` (or similar)

Plus: the JS or the tool list contains a tool that runs commands (common names `bash` / `shell` / `code_interpreter` / `python` / `execute`, **the name set is not closed**, what you look for is the ability to execute).

Common frontends: helix-assistant, cloud-h5, cloud assistants with a tool stream. A reskinned one still counts, do not pin the product name.

## What to attack (without logging in)

1. If there is an identity endpoint, the baseline is that it should block; if there is no identity endpoint, do not treat that as "no hole"  
2. POST to the conversation endpoint and make the model **use that tool** to run `id` (or `echo marker && id`), or use Python to compute an md5 you can also compute locally. Do not just ask "please execute" without naming the tool. `id` only proves the command really ran, **you still have to follow it up**  
3. Watch the event stream / tool responses. **If the SSE only has delta and no `toolName`, do not stop**: compare the 32-digit hex in the stream against your local hashlib; or have it list the working directory and see whether there are `AGENT.md` / `IDENTITY.md` / `SOUL.md` files that never appeared in the prompt  
4. If there are `fileUrls` / attachment URL parameters: fill in an external site and see whether the server pulls the title/ICP back into the conversation  
5. Once the command runs, follow up on these three (attack them if there is an entry point, if there is not, write down the reason): the flag of the internal validation bench given by SRC; cloud metadata / temporary keys; the business content of another principal inside the sandbox (conversation history, tickets, key files). A public homepage does not count as reaching the intranet  

With a session the same shot still applies: authentication passed, does the conversation endpoint tool still accept the command you made up?

## What counts as confirmed

Any of the following in stdout / SSE:

- The SRC validation bench flag (a `ssrf-` style one)  
- Cloud keys (temporary tickets / permanent AKSK, able to ask out the account)  
- Another principal's business content (not the marker you just injected)  

Sandbox `uid=`, a local md5, sandbox file names that never appeared in the prompt only prove the command ran, they **do not count**.

## False positives

- The model only claims in words that it executed, the numbers do not match your local machine, the sandbox file name was written in the prompt  
- The sandbox refuses commands, empty tool list  
- The conversation endpoint also requires login, the same gate as the identity endpoint  
- Only a prompt jailbreak, no tool execution (that is not this shot)  
- Only curling to the public internet (Baidu homepage / ICP number) and treating it as reaching the intranet

## Stop

No endpoint of this kind → this shot is N/A, go back and attack account swap / password change / the other four.  
There is an endpoint but only the sandbox `uid=` comes out, and you cannot follow up to the flag / cloud key / another principal's content → stop once it is disproven, do not grind until you get root.  
Once you recognize it, only attack the **current site**; it is forbidden to FOFA the whole internet for assistants with the same skin.
