using System;
using System.Runtime.InteropServices;
using Atrium.Tour.Protocol;
using UnityEngine;

namespace Atrium.Tour
{
    /// <summary>
    /// The single entry point between the Atrium app and this Unity build.
    /// Place on a GameObject named "TourBridge". The web app calls
    /// unityInstance.SendMessage("TourBridge", "Receive", json); replies go out through
    /// Plugins/WebGL/TourBridge.jslib to window.__atriumTour.emit(json).
    /// </summary>
    public class TourBridge : MonoBehaviour
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")] private static extern void AtriumEmit(string json);
#else
        private static void AtriumEmit(string json) => Debug.Log("[tour → app] " + json);
#endif
        public static TourBridge Instance { get; private set; }

        /// <summary>Raised for every valid message from the app.</summary>
        public event Action<AppMessage> OnMessage;

        private void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(gameObject); return; }
            Instance = this;
            DontDestroyOnLoad(gameObject);
        }

        /// <summary>Called by the app (SendMessage). Invalid messages are reported, never thrown.</summary>
        public void Receive(string json)
        {
            AppMessage msg;
            try { msg = TourProtocol.DecodeAppMessage(json); }
            catch (Exception e) { Debug.LogWarning("[tour] ignored message: " + e.Message); return; }
            OnMessage?.Invoke(msg);
        }

        public void Emit(object engineMessage) => AtriumEmit(TourProtocol.Encode(engineMessage));
    }
}
