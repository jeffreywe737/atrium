using System.Collections;
using System.Linq;
using Atrium.Tour.CameraRig;
using Atrium.Tour.House;
using Atrium.Tour.Player;
using Atrium.Tour.Presence;
using Atrium.Tour.Protocol;
using UnityEngine;
using UnityEngine.Networking;

namespace Atrium.Tour
{
    /// <summary>
    /// Game loop glue: receives protocol messages, loads the house, drives the player, cameras and
    /// presence, and reports room changes and the player's pose back to the app.
    /// </summary>
    public class TourController : MonoBehaviour
    {
        [Tooltip("Where house descriptions are fetched: {0} = listing id. Falls back to StreamingAssets/houses/{layout}.json")]
        public string houseUrlTemplate = "/api/listings/{0}/house";
        public string fallbackLayout = "apartment";
        public HouseBuilder builder;
        public PlayerController player;
        public DollhouseCamera dollhouse;
        public PresenceManager presence;
        public float poseHz = 10f;

        private HouseDescription house;
        private string mode = "walk";
        private string room;
        private float poseTimer;

        private void Start() => TourBridge.Instance.OnMessage += Handle;
        private void OnDestroy() { if (TourBridge.Instance) TourBridge.Instance.OnMessage -= Handle; }

        private void Handle(AppMessage msg)
        {
            switch (msg)
            {
                case LoadMsg m: mode = m.mode; StartCoroutine(Load(m.listingId, m.startRoom)); break;
                case SetModeMsg m: SetMode(m.mode); break;
                case GoToRoomMsg m:
                    var target = house?.Get(m.room);
                    if (target != null && room != null && player.WalkTo(room, target)) TourBridge.Instance.Emit(EngineMessages.Walking(target.id));
                    break;
                case InputMsg m: player.SetIntent(m); break;
                case CameraMsg m: if (m.zoomBy.HasValue && player.viewCamera) player.viewCamera.fieldOfView = Mathf.Clamp(player.viewCamera.fieldOfView + m.zoomBy.Value, 35, 90); break;
                case PresenceMsg m: presence.Apply(m); break;
                case PresenceLeaveMsg m: presence.Remove(m.id); break;
            }
        }

        private IEnumerator Load(string listingId, string startRoom)
        {
            string json = null;
            using (var req = UnityWebRequest.Get(string.Format(houseUrlTemplate, listingId)))
            {
                yield return req.SendWebRequest();
                if (req.result == UnityWebRequest.Result.Success) json = req.downloadHandler.text;
            }
            if (json == null)
            {
                using var local = UnityWebRequest.Get(System.IO.Path.Combine(Application.streamingAssetsPath, "houses", fallbackLayout + ".json"));
                yield return local.SendWebRequest();
                if (local.result != UnityWebRequest.Result.Success) { TourBridge.Instance.Emit(EngineMessages.Error("House description not found", false)); yield break; }
                json = local.downloadHandler.text;
            }
            house = JsonUtility.FromJson<HouseDescription>(json);
            builder.Build(house);
            player.House = house;
            var start = house.Get(startRoom) ?? house.rooms.FirstOrDefault(r => r.kind == "living") ?? house.rooms[0];
            player.PlaceAt(start);
            room = start.id;
            SetMode(mode);
            TourBridge.Instance.Emit(EngineMessages.Ready(house.rooms.Select(r => new RoomInfo { id = r.id, name = r.name }).ToArray(), mode));
            TourBridge.Instance.Emit(EngineMessages.RoomChanged(room));
        }

        private void SetMode(string m)
        {
            mode = m;
            dollhouse.SetActive(m == "dollhouse", house);
            player.enabled = m != "dollhouse";
        }

        private void Update()
        {
            if (house == null) return;
            var pose = player.CurrentPose();
            var here = house.RoomAt(pose.x, pose.z);
            if (here != null && here.id != room)
            {
                room = here.id;
                TourBridge.Instance.Emit(EngineMessages.RoomChanged(room));
                if (!player.IsWalkingRoute) TourBridge.Instance.Emit(EngineMessages.Walking(null));
            }
            poseTimer += Time.deltaTime;
            if (poseTimer >= 1f / poseHz) { poseTimer = 0; TourBridge.Instance.Emit(EngineMessages.PoseMsg(pose, room)); }
        }
    }
}
