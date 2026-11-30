using System.Collections.Generic;
using Atrium.Tour.Protocol;
using UnityEngine;

namespace Atrium.Tour.Presence
{
    /// <summary>
    /// Other people in a live guided visit (agent, family). Each "presence" message updates an
    /// avatar; avatars glide between the ~10 updates a second. A floor ring shows where the
    /// agent is pointing.
    /// </summary>
    public class PresenceManager : MonoBehaviour
    {
        public GameObject avatarPrefab;     // humanoid with a TextMesh name tag child named "Name"
        public GameObject pointerPrefab;    // flat ring
        public Color agentColor = new(0.04f, 0.48f, 0.35f);

        private class Avatar { public GameObject go; public GameObject pointer; public Vector3 target; public float targetYaw; public string room; }
        private readonly Dictionary<string, Avatar> avatars = new();

        public void Apply(PresenceMsg m)
        {
            if (!avatars.TryGetValue(m.id, out var a))
            {
                a = new Avatar { go = Instantiate(avatarPrefab, transform), pointer = Instantiate(pointerPrefab, transform) };
                a.go.name = "Avatar_" + m.id;
                var tag = a.go.transform.Find("Name")?.GetComponent<TextMesh>();
                if (tag) tag.text = m.name;
                foreach (var r in a.go.GetComponentsInChildren<Renderer>()) if (m.role == "agent") r.material.color = agentColor;
                a.go.transform.position = PlanSpace.ToUnity(m.pose.x, m.pose.z);
                avatars[m.id] = a;
            }
            a.target = PlanSpace.ToUnity(m.pose.x, m.pose.z);
            a.targetYaw = PlanSpace.YawToUnityDegrees(m.pose.yaw);
            a.room = m.room;
            a.pointer.SetActive(m.pointer != null);
            if (m.pointer != null) a.pointer.transform.position = PlanSpace.ToUnity(m.pointer.x, m.pointer.z, 0.02f);
        }

        public void Remove(string id)
        {
            if (!avatars.TryGetValue(id, out var a)) return;
            Destroy(a.go); Destroy(a.pointer); avatars.Remove(id);
        }

        public string RoomOf(string id) => avatars.TryGetValue(id, out var a) ? a.room : null;

        private void Update()
        {
            var k = 1f - Mathf.Exp(-Time.deltaTime * 8f);
            foreach (var a in avatars.Values)
            {
                a.go.transform.position = Vector3.Lerp(a.go.transform.position, a.target, k);
                a.go.transform.rotation = Quaternion.Slerp(a.go.transform.rotation, Quaternion.Euler(0, a.targetYaw, 0), k);
            }
        }
    }
}
