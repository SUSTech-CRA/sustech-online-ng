# 使用 SSL VPN 说明

查看如何[申请回校 VPN](/service/network/apply-for-vpn/)。

1. 下载客户端 <https://vpn.sustech.edu.cn/com/welcome.html> 或者 <https://vpn.sustech.edu.cn/com/installClient.html>
   * Windows 电脑需用 IE 浏览器打开，并信任证书。
   * Mac 电脑需用 Safari 浏览器打开，并信任证书。
   * 如需使用 Chrome 浏览器访问，会提示“您的连接不是私密连接”，点击旁边空白区域，输入“thisisunsafe”。
2. 打开客户端，选择账号登录，填写配置
   - 服务器地址：https://vpn.sustech.edu.cn
   - 若该域名无法访问，可改用备用地址：<https://116.7.234.50> 或 <https://110.65.147.50>。
   - 官方入口：[南方科技大学官网「常用系统」中的 VPN 系统](https://www.sustech.edu.cn/zh/common-systems.html)。
   - 用户名：8位学号
   - 密码：VPN 系统密码（可能与 CAS 密码不同）

*提示：此VPN的用途仅限回校访问数据库，无法作为其他用途。*

## 第三方客户端：EZ4Connect 南科大版

如果不想用 IE / Safari 安装官方客户端，也可以使用同学维护的开源客户端 [EZ4Connect 南科大版](https://github.com/Young-wm/EZ4Connect-SUSTech)。它基于 [EZ4Connect](https://github.com/chenx-dust/EZ4Connect) 和 [zju-connect](https://github.com/Mythologyli/zju-connect)，已预设好南科大的服务器地址，支持 Windows、macOS 和 Linux。

1. 在 [Releases 页面](https://github.com/Young-wm/EZ4Connect-SUSTech/releases) 下载对应系统的安装包
   * Windows：解压 `windows-x64.zip` 后运行 `EZ4Connect.exe`
   * macOS：打开 `.dmg` 拖入「应用程序」。安装包未经 Apple 公证，首次打开前需在终端执行 `sudo xattr -rd com.apple.quarantine /Applications/EZ4Connect-SUSTech.app`
   * Linux：给 `.AppImage` 加上可执行权限后运行
2. 首次启动时跟随配置引导，用户名填 8 位学号，密码填 VPN 系统密码
3. 点击「连接服务器」。浏览器访问校内资源前点击「设置系统代理」，或自行使用本地代理 `127.0.0.1:11080`（SOCKS5）/ `127.0.0.1:11081`（HTTP）

* 如果刚从校园网切换到其他网络后连不上，可在配置引导的服务器一步改用备用入口。
* 这不是学校官方软件，遇到问题请到项目的 [Issues](https://github.com/Young-wm/EZ4Connect-SUSTech/issues) 反馈，不要找信息中心。
* 在配置引导里填写的密码，或连接时勾选「记住登录信息」后保存的密码，只经过 Base64 编码存放在本机配置文件中，并没有加密。在公用电脑上请把密码留空，连接时再输入，并且不要勾选记住。
