using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

internal static class Launcher
{
    [STAThread]
    private static int Main(string[] args)
    {
        bool verify = args.Length == 2 && args[0] == "--verify";
        try
        {
            string root = verify ? Path.GetFullPath(args[1]) :
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "CodePlay-PostgreSQL");
            string install = Path.Combine(root, "python-postgresql-v5");
            string app = Path.Combine(install, "CodePlay");
            using (var gate = new Mutex(false, @"Local\CodePlayPostgreSQLInstallerV1"))
            {
                try { gate.WaitOne(); }
                catch (AbandonedMutexException) { }
                try
                {
                    if (!File.Exists(Path.Combine(install, "ready")))
                    {
                        Directory.CreateDirectory(root);
                        string staging = Path.Combine(root, "setup-" + Guid.NewGuid().ToString("N"));
                        Directory.CreateDirectory(staging);
                        using (Stream payload = Assembly.GetExecutingAssembly().GetManifestResourceStream("CodePlay.zip"))
                        using (var zip = new ZipArchive(payload, ZipArchiveMode.Read))
                            zip.ExtractToDirectory(staging);
                        File.WriteAllText(Path.Combine(staging, "ready"), "1");
                        Directory.Move(staging, install);
                    }
                }
                finally { gate.ReleaseMutex(); }
            }

            string python = Path.Combine(app, "runtime", "python.exe");
            string command = "\"" + Path.Combine(app, "app.py") + "\" --data-dir \"" + root + "\"";
            var info = new ProcessStartInfo(python)
            {
                Arguments = verify ? command + " --verify" : command,
                WorkingDirectory = app,
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardError = true
            };
            using (Process process = Process.Start(info))
            {
                string error = process.StandardError.ReadToEnd();
                process.WaitForExit();
                if (process.ExitCode != 0)
                    throw new InvalidOperationException(error.Length == 0 ? "Python could not start." : error);
            }
            return 0;
        }
        catch (Exception error)
        {
            if (!verify)
                MessageBox.Show(error.Message, "CodePlay", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}


