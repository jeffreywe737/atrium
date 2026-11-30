// C# copy of packages/tour-protocol/src/index.ts — keep both in sync (PROTOCOL_VERSION).
// Messages travel as JSON envelopes: { "v": 1, "msg": { "type": "...", ... } }.
using System;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using UnityEngine;

namespace Atrium.Tour.Protocol
{
    public static class TourProtocol
    {
        public const int Version = 1;

        public static string Encode(object msg) => JsonConvert.SerializeObject(new { v = Version, msg });

        /// <summary>Parses an app→engine envelope. Throws FormatException when invalid.</summary>
        public static AppMessage DecodeAppMessage(string json)
        {
            var env = JObject.Parse(json);
            if ((int?)env["v"] != Version) throw new FormatException($"Unsupported tour protocol version {env["v"]}");
            var msg = env["msg"] as JObject ?? throw new FormatException("missing msg");
            var type = (string)msg["type"] ?? throw new FormatException("missing type");
            AppMessage m = type switch
            {
                "load" => msg.ToObject<LoadMsg>(),
                "setMode" => msg.ToObject<SetModeMsg>(),
                "goToRoom" => msg.ToObject<GoToRoomMsg>(),
                "input" => msg.ToObject<InputMsg>(),
                "camera" => msg.ToObject<CameraMsg>(),
                "presence" => msg.ToObject<PresenceMsg>(),
                "presenceLeave" => msg.ToObject<PresenceLeaveMsg>(),
                "focus" => new FocusMsg(),
                _ => throw new FormatException("unknown type " + type),
            };
            var why = m.Check();
            if (why != null) throw new FormatException("Invalid tour message: " + why);
            return m;
        }

        public static bool IsMode(string m) => m == "walk" || m == "photos" || m == "dollhouse";
        public static bool IsAxis(float? v) => v == null || (v >= -1f && v <= 1f);
    }

    /// <summary>
    /// Floor-plan coordinates (metres): x = east, z = south, yaw 0 = looking north (toward -z), radians.
    /// Unity is left-handed with +z forward, so plan z is mirrored and yaw is negated.
    /// </summary>
    public static class PlanSpace
    {
        public static Vector3 ToUnity(float x, float z, float y = 0f) => new Vector3(x, y, -z);
        public static (float x, float z) FromUnity(Vector3 p) => (p.x, -p.z);
        public static float YawToUnityDegrees(float yaw) => -yaw * Mathf.Rad2Deg;
        public static float UnityDegreesToYaw(float deg) => -deg * Mathf.Deg2Rad;
    }

    [Serializable] public class Pose { public float x; public float z; public float yaw; }
    [Serializable] public class PlanPoint { public float x; public float z; }

    public abstract class AppMessage { public string type; public virtual string Check() => null; }
    public class LoadMsg : AppMessage { public string listingId; public string mode; public string startRoom;
        public override string Check() => string.IsNullOrEmpty(listingId) ? "load needs listingId" : !TourProtocol.IsMode(mode) ? "load needs a valid mode" : null; }
    public class SetModeMsg : AppMessage { public string mode; public override string Check() => TourProtocol.IsMode(mode) ? null : "unknown mode"; }
    public class GoToRoomMsg : AppMessage { public string room; public override string Check() => string.IsNullOrEmpty(room) ? "goToRoom needs room" : null; }
    public class InputMsg : AppMessage { public float? move; public float? strafe; public float? turn;
        public override string Check() => TourProtocol.IsAxis(move) && TourProtocol.IsAxis(strafe) && TourProtocol.IsAxis(turn) ? null : "input axes must be between -1 and 1"; }
    public class CameraMsg : AppMessage { public float? zoomBy; public bool? auto; public bool? reset; }
    public class PresenceMsg : AppMessage { public string id; public string name; public string role; public Pose pose; public string room; public PlanPoint pointer; public bool speaking;
        public override string Check() => string.IsNullOrEmpty(id) ? "presence needs id" : role != "agent" && role != "buyer" && role != "guest" ? "unknown role" : pose == null ? "presence needs a pose" : null; }
    public class PresenceLeaveMsg : AppMessage { public string id; }
    public class FocusMsg : AppMessage { }

    // ---------- engine → app ----------
    public static class EngineMessages
    {
        public static object Ready(RoomInfo[] rooms, string mode) => new { type = "ready", rooms, mode };
        public static object RoomChanged(string room) => new { type = "roomChanged", room };
        public static object Walking(string toRoom) => new { type = "walking", toRoom };
        public static object PoseMsg(Pose pose, string room) => new { type = "pose", pose, room };
        public static object Loading(string room) => new { type = "loading", room };
        public static object Error(string message, bool recoverable) => new { type = "error", message, recoverable };
        public static object Interacted() => new { type = "interacted" };
    }

    [Serializable] public class RoomInfo { public string id; public string name; }
}
