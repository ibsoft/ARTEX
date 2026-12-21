# 12 · Source index

## Official documentation

- Security guidelines: https://developers.weixin.qq.com/miniprogram/dev/framework/security.html
- Common risks: https://developers.weixin.qq.com/miniprogram/security/basic/risk.html
- Login: https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/login.html
- code2Session: https://developers.weixin.qq.com/miniprogram/dev/api-backend/open-api/login/auth.code2Session.html
- Phone number: https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/getPhoneNumber.html
- DB rules: https://developers.weixin.qq.com/miniprogram/dev/wxcloud/guide/database/security-rules.html
- Cloud function rules: https://developers.weixin.qq.com/miniprogram/dev/wxcloud/guide/functions/security-rules.html
- Storage rules: https://developers.weixin.qq.com/miniprogram/dev/wxcloud/guide/storage/security-rules.html
- Business domain: https://developers.weixin.qq.com/miniprogram/dev/framework/ability/domain.html
- Plugins: https://developers.weixin.qq.com/miniprogram/dev/framework/plugin
- Worker: https://developers.weixin.qq.com/miniprogram/dev/framework/workers.html
- WXWebAssembly: https://developers.weixin.qq.com/miniprogram/dev/framework/performance/wasm.html
- Skyline: https://developers.weixin.qq.com/miniprogram/dev/framework/runtime/skyline/introduction.html
- Code hardening: https://developers.weixin.qq.com/miniprogram/dev/devtools/code_obfuscation.html
- Source Map: https://developers.weixin.qq.com/miniprogram/dev/devtools/sourcemap.html
- Automation: https://developers.weixin.qq.com/miniprogram/dev/devtools/auto/
- Interface vulnerability scanning: https://developers.weixin.qq.com/miniprogram/dev/devtools/vulnerability.html
- Payment signing and signature verification: https://pay.weixin.qq.com/doc/v3/merchant/4012365342
- Payment best practices: https://pay.weixin.qq.com/doc/v3/merchant/4012073699
- Payment public key signature verification: https://pay.weixin.qq.com/doc/v3/merchant/4013053249

## Methodology / cases

- WeChat mini-program penetration testing guide: https://sanshiok.com/archive/14.html
- WeChat mini-program penetration testing: https://c1oudfl0w0.github.io/blog/2025/07/23/%E5%BE%AE%E4%BF%A1%E5%B0%8F%E7%A8%8B%E5%BA%8F%E6%B8%97%E9%80%8F/
- App and mini-program penetration testing: traffic capture, certificate pinning bypass and decompilation: https://xycovo.com/posts/app-miniprogram-pentest-primer/
- Notes on a WeChat mini-program penetration testing session: https://forum.butian.net/share/1227
- SRC case | the process of finding four vulnerabilities in a company mini program: https://cloud.tencent.com/developer/article/2391325
- Vulnerability hunting in a sign-encrypted mini program: https://www.anquanke.com/post/id/299052
- WeChat mini-program cloud development database penetration testing: https://dawnnnnnn.com/2023/06/:/day/%E5%BE%AE%E4%BF%A1%E5%B0%8F%E7%A8%8B%E5%BA%8F%E4%BA%91%E5%BC%80%E5%8F%91%E6%95%B0%E6%8D%AE%E5%BA%93%E6%B8%97%E9%80%8F/index.html
- The five veins of WeChat mini-program penetration testing: https://www.cnblogs.com/dxp5201/articles/17814600.html
- Automated auditing of WeChat mini programs: from unpacking to Agent-based intelligent analysis: https://www.bx33661.com/blog/wechat-miniapp-security-audit
- WeChat mini-program security requirement baseline: https://www.secrss.com/articles/34011
- How the regulator discovers unencrypted mini programs: https://www.secrss.com/articles/82117
- KeyMagnet credential leak research: https://www.secrss.com/articles/79472
- MiniCAT cross-page request forgery: https://www.secrss.com/articles/78855

## Tools

- KillWxapkg: https://github.com/Ackites/KillWxapkg
- wedecode: https://github.com/biggerstar/wedecode
- unveilr mirror: https://github.com/AnkioTomas/unveilr
- wxapkg-dump: https://github.com/RYF5584/wxapkg-dump
- seeWxapkg: https://github.com/Leslie-SSS/seeWxapkg
- Gwxapkg: https://github.com/25smoking/Gwxapkg
- wx-mp-mcp: https://github.com/WhiteNightShadow/wx-mp-mcp
- WMPFDebugger: https://github.com/evi0s/WMPFDebugger
- miniprogram-automator: https://www.npmjs.com/package/miniprogram-automator
- wechat-devtools-mcp: https://github.com/WaterTian/wechat-devtools-mcp
- miniapp-audit-skills: https://github.com/bx33661/miniapp-audit-skills
- wxmini-security-audit: https://github.com/sssmmmwww/wxmini-security-audit
- gitleaks: https://github.com/gitleaks/gitleaks
- semgrep: https://github.com/semgrep/semgrep
- ast-grep: https://github.com/ast-grep/ast-grep
- webcrack: https://github.com/j4k0xb/webcrack
- synchrony: https://github.com/relative/synchrony
- decode-js: https://github.com/xzgc/jsjiami
- wabt: https://github.com/WebAssembly/wabt
- mitmproxy: https://github.com/mitmproxy/mitmproxy
- r0capture: https://github.com/r0ysue/r0capture

## Standards

- OWASP MASTG: https://mas.owasp.org/MASTG/
- OWASP API Top 10: https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- NetEase SRC industry security testing specification: https://aq.163.com/noticeDetail/?id=247
- Tencent TSRC: https://security.tencent.com/index.php/blog/msg/330
- 360SRC rules: https://security.360.cn/Reward/rules
- BILISRC rules: https://security.bilibili.com/announcement/28
- Liepin SRC: https://security.liepin.com/announcement/msg/153
