using System;
using System.Collections.Generic;
using System.Text;

namespace App.Application.Interfaces.Middleware
{
    public interface IExceptionService
    {
        event Action<Exception, string>? OnExceptionCaught;
        void Notify(Exception ex, string message);
    }
}
