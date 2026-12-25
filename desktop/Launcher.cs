using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace NarutoCardGameLauncher
{
    public class LauncherForm : Form
    {
        private HttpListener _listener;
        private Thread _serverThread;
        private string _rootDir;
        private string _baseUrl;
        private Label _statusLabel;
        private bool _running;

        private static readonly Dictionary<string, string> MimeTypes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            { ".html", "text/html; charset=utf-8" },
            { ".css",  "text/css; charset=utf-8" },
            { ".js",   "application/javascript; charset=utf-8" },
            { ".json", "application/json; charset=utf-8" },
            { ".webp", "image/webp" },
            { ".svg",  "image/svg+xml" },
            { ".png",  "image/png" },
            { ".jpg",  "image/jpeg" },
            { ".jpeg", "image/jpeg" },
            { ".md",   "text/markdown; charset=utf-8" }
        };

        public LauncherForm()
        {
            _rootDir = AppDomain.CurrentDomain.BaseDirectory;
            if (!File.Exists(Path.Combine(_rootDir, "index.html")))
            {
                string parent = Directory.GetParent(_rootDir.TrimEnd('\\')).FullName;
                if (File.Exists(Path.Combine(parent, "index.html")))
                {
                    _rootDir = parent;
                }
            }

            this.Text = "火影忍者卡牌模擬器 — NARUTO CARD GAME";
            this.Size = new Size(460, 235);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.FixedSingle;
            this.MaximizeBox = false;
            this.BackColor = Color.FromArgb(255, 253, 249);

            var title = new Label
            {
                Text = "火影忍者卡牌遊戲 · 線上對戰模擬器",
                Font = new Font("Microsoft JhengHei", 13f, FontStyle.Bold),
                ForeColor = Color.FromArgb(51, 38, 29),
                AutoSize = true,
                Location = new Point(22, 18)
            };

            _statusLabel = new Label
            {
                Text = "正在啟動本機遊戲伺服器...",
                Font = new Font("Microsoft JhengHei", 9.5f),
                ForeColor = Color.FromArgb(125, 104, 88),
                AutoSize = false,
                Size = new Size(405, 42),
                Location = new Point(22, 52)
            };

            var btnOpen = CreateStyledButton("開啟遊戲視窗 (App 模式)", new Point(22, 102), new Size(196, 38), Color.FromArgb(217, 115, 54), Color.White);
            btnOpen.Click += (s, e) => OpenGameWindow(true);

            var btnBrowser = CreateStyledButton("用一般瀏覽器開啟 / 多開連線", new Point(228, 102), new Size(196, 38), Color.FromArgb(249, 234, 219), Color.FromArgb(124, 53, 19));
            btnBrowser.Click += (s, e) => OpenGameWindow(false);

            var btnCopy = CreateStyledButton("複製本機網址", new Point(22, 148), new Size(196, 34), Color.White, Color.FromArgb(51, 38, 29));
            btnCopy.Click += (s, e) =>
            {
                if (!string.IsNullOrEmpty(_baseUrl))
                {
                    Clipboard.SetText(_baseUrl);
                    _statusLabel.Text = "已複製網址：" + _baseUrl + "\n（保持此視窗開啟即可持續遊玩）";
                }
            };

            var btnExit = CreateStyledButton("關閉並結束", new Point(228, 148), new Size(196, 34), Color.FromArgb(75, 56, 42), Color.White);
            btnExit.Click += (s, e) => this.Close();

            this.Controls.Add(title);
            this.Controls.Add(_statusLabel);
            this.Controls.Add(btnOpen);
            this.Controls.Add(btnBrowser);
            this.Controls.Add(btnCopy);
            this.Controls.Add(btnExit);

            this.Load += (s, e) =>
            {
                if (StartServer())
                {
                    _statusLabel.Text = "伺服器運行中：" + _baseUrl + "\n支援跨網路 P2P 連線對戰，保持此視窗開啟即可遊玩。";
                    OpenGameWindow(true);
                }
                else
                {
                    _statusLabel.Text = "無法啟動本機連接埠，改為直接開啟 index.html。";
                    Process.Start(new ProcessStartInfo(Path.Combine(_rootDir, "index.html")) { UseShellExecute = true });
                }
            };

            this.FormClosing += (s, e) => StopServer();
        }

        private Button CreateStyledButton(string text, Point loc, Size size, Color bg, Color fg)
        {
            var b = new Button
            {
                Text = text,
                Location = loc,
                Size = size,
                BackColor = bg,
                ForeColor = fg,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Microsoft JhengHei", 9.5f, FontStyle.Bold),
                Cursor = Cursors.Hand
            };
            b.FlatAppearance.BorderColor = Color.FromArgb(223, 197, 171);
            b.FlatAppearance.BorderSize = 1;
            return b;
        }

        private bool StartServer()
        {
            for (int port = 8766; port <= 8799; port++)
            {
                try
                {
                    var listener = new HttpListener();
                    string prefix = "http://localhost:" + port + "/";
                    listener.Prefixes.Add(prefix);
                    listener.Start();
                    _listener = listener;
                    _baseUrl = prefix;
                    _running = true;
                    _serverThread = new Thread(ServeLoop) { IsBackground = true };
                    _serverThread.Start();
                    return true;
                }
                catch
                {
                    // Try next port
                }
            }
            return false;
        }

        private void StopServer()
        {
            _running = false;
            try { if (_listener != null) _listener.Stop(); } catch { }
            try { if (_listener != null) _listener.Close(); } catch { }
        }

        private void ServeLoop()
        {
            while (_running && _listener != null && _listener.IsListening)
            {
                try
                {
                    var ctx = _listener.GetContext();
                    string reqPath = Uri.UnescapeDataString(ctx.Request.Url.AbsolutePath).TrimStart('/');
                    if (string.IsNullOrWhiteSpace(reqPath)) reqPath = "index.html";
                    string fullPath = Path.GetFullPath(Path.Combine(_rootDir, reqPath.Replace('/', Path.DirectorySeparatorChar)));

                    if (fullPath.StartsWith(_rootDir, StringComparison.OrdinalIgnoreCase) && File.Exists(fullPath))
                    {
                        string ext = Path.GetExtension(fullPath);
                        string mime;
                        if (!MimeTypes.TryGetValue(ext, out mime)) mime = "application/octet-stream";
                        byte[] bytes = File.ReadAllBytes(fullPath);
                        ctx.Response.ContentType = mime;
                        ctx.Response.ContentLength64 = bytes.Length;
                        ctx.Response.OutputStream.Write(bytes, 0, bytes.Length);
                    }
                    else
                    {
                        ctx.Response.StatusCode = 404;
                        byte[] err = Encoding.UTF8.GetBytes("404 Not Found");
                        ctx.Response.OutputStream.Write(err, 0, err.Length);
                    }
                    ctx.Response.Close();
                }
                catch
                {
                    if (!_running) break;
                }
            }
        }

        private void OpenGameWindow(bool appMode)
        {
            if (string.IsNullOrEmpty(_baseUrl)) return;
            if (appMode)
            {
                string[] browsers = new[]
                {
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe")
                };
                foreach (string b in browsers)
                {
                    if (File.Exists(b))
                    {
                        Process.Start(b, "--app=" + _baseUrl + " --window-size=1480,920");
                        return;
                    }
                }
            }
            Process.Start(new ProcessStartInfo(_baseUrl) { UseShellExecute = true });
        }

        [STAThread]
        public static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new LauncherForm());
        }
    }
}
