using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

class SoftHour {
    delegate bool Visit(IntPtr window, IntPtr arg);
    [DllImport("user32.dll")] static extern bool EnumWindows(Visit visit, IntPtr arg);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr hwnd,StringBuilder text,int n);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd,out int pid);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr hwnd,int cmd);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr hwnd,IntPtr after,int x,int y,int width,int height,uint flags);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hwnd);

    [DllImport("user32.dll")] static extern int GetWindowLongW(IntPtr hwnd,int index);
    [DllImport("user32.dll")] static extern int SetWindowLongW(IntPtr hwnd,int index,int value);
    [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr hwnd,uint key,byte alpha,uint flags);
    static void Tint(IntPtr hwnd){
        const int extended=-20,layered=0x80000;
        int old=GetWindowLongW(hwnd,extended);
        SetWindowLongW(hwnd,extended,old|layered);
        if(!SetLayeredWindowAttributes(hwnd,0,230,2))SetWindowLongW(hwnd,extended,old);
    }

    static IntPtr Find(){
        var result=IntPtr.Zero;
        EnumWindows(delegate(IntPtr h,IntPtr unused){
            if(!IsWindowVisible(h))return true;
            var b=new StringBuilder(128);
            GetWindowText(h,b,b.Capacity);
            if(b.ToString()!="Today · SoftHour" && b.ToString()!="SoftHour Widget")return true;
            int pid;
            GetWindowThreadProcessId(h,out pid);
            try{
                using(var p=Process.GetProcessById(pid)){
                    if(p.ProcessName!="chrome")return true;
                }
            }catch(ArgumentException){return true;}
            result=h;
            return false;
        },IntPtr.Zero);
        return result;
    }
    [STAThread] static void Main(){
        using(var gate=new Mutex(false,"Local\\SoftHourWidgetLaunch")){
            if(!gate.WaitOne(0))return;
            try{
                var h=Find();
                if(h==IntPtr.Zero){
                    string chrome=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"Google","Chrome","Application","chrome.exe");
                    if(!File.Exists(chrome))chrome="chrome.exe";
                    Process.Start(chrome,"--app=https://softhour-planner-beryl.vercel.app/?widget=1 --window-size=380,452");
                    for(int i=0;i<160 && h==IntPtr.Zero;i++){Thread.Sleep(250);h=Find();}
                }
                if(h==IntPtr.Zero)return;
                ShowWindow(h,9);
                var area=Screen.FromHandle(h).WorkingArea;
                int width=Math.Min(380,area.Width-32),height=Math.Min(452,area.Height-32);
                SetWindowPos(h,IntPtr.Zero,area.Right-width-16,area.Top+16,width,height,0x0040);
                Tint(h);
                SetForegroundWindow(h);
            }finally{gate.ReleaseMutex();}
        }
    }
}