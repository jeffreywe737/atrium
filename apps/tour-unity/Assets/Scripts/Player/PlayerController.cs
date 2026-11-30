using System.Collections.Generic;
using Atrium.Tour.House;
using Atrium.Tour.Protocol;
using UnityEngine;

namespace Atrium.Tour.Player
{
    /// <summary>
    /// First-person visitor: 1.6 m eye height, collides with walls (CharacterController), walks
    /// through doorways to a chosen room. Movement intent comes from the app's controls through
    /// the protocol ("input" messages), merged with local keyboard input in the editor.
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public class PlayerController : MonoBehaviour
    {
        public float walkSpeed = 1.7f;       // m/s, same as the web engine
        public float turnSpeed = 1.6f;       // rad/s
        public float eyeHeight = 1.6f;
        public Camera viewCamera;

        private CharacterController body;
        private float move, strafe, turn;
        private readonly Queue<Vector3> route = new();
        public HouseDescription House { get; set; }
        public bool IsWalkingRoute => route.Count > 0;

        private void Awake()
        {
            body = GetComponent<CharacterController>();
            body.height = 1.75f; body.radius = 0.25f; body.center = new Vector3(0, 0.875f, 0);
            if (viewCamera) viewCamera.transform.localPosition = new Vector3(0, eyeHeight, 0);
        }

        public void SetIntent(InputMsg m)
        {
            if (m.move.HasValue) move = m.move.Value;
            if (m.strafe.HasValue) strafe = m.strafe.Value;
            if (m.turn.HasValue) turn = m.turn.Value;
            if (move != 0 || strafe != 0) route.Clear(); // manual input cancels a guided walk
        }

        public void PlaceAt(Room r)
        {
            route.Clear();
            body.enabled = false;
            transform.position = PlanSpace.ToUnity(r.standX, r.standZ);
            transform.rotation = Quaternion.Euler(0, PlanSpace.YawToUnityDegrees(r.look), 0);
            body.enabled = true;
        }

        /// <summary>Walk to a room through the doorways on the way.</summary>
        public bool WalkTo(string fromRoom, Room target)
        {
            if (House == null) return false;
            var path = House.RoomPath(fromRoom, target.id);
            if (path == null) return false;
            route.Clear();
            for (var i = 0; i < path.Count - 1; i++)
            {
                var d = House.DoorBetween(path[i], path[i + 1]);
                if (d != null) route.Enqueue(PlanSpace.ToUnity(d.Center.x, d.Center.y));
            }
            route.Enqueue(PlanSpace.ToUnity(target.standX, target.standZ));
            return true;
        }

        public Pose CurrentPose()
        {
            var (x, z) = PlanSpace.FromUnity(transform.position);
            return new Pose { x = x, z = z, yaw = PlanSpace.UnityDegreesToYaw(transform.eulerAngles.y) };
        }

        private void Update()
        {
#if UNITY_EDITOR
            // keyboard in the editor; in the browser the app forwards its own keyboard/touch input
            var k = UnityEngine.InputSystem.Keyboard.current;
            if (k != null)
            {
                move = (k.wKey.isPressed || k.upArrowKey.isPressed ? 1 : 0) - (k.sKey.isPressed || k.downArrowKey.isPressed ? 1 : 0);
                strafe = (k.dKey.isPressed ? 1 : 0) - (k.aKey.isPressed ? 1 : 0);
                turn = (k.rightArrowKey.isPressed || k.eKey.isPressed ? 1 : 0) - (k.leftArrowKey.isPressed || k.qKey.isPressed ? 1 : 0);
            }
#endif
            var dt = Time.deltaTime;
            if (route.Count > 0)
            {
                var target = route.Peek();
                var to = target - transform.position; to.y = 0;
                if (to.magnitude < 0.08f) { route.Dequeue(); return; }
                var dir = to.normalized;
                transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(dir), dt * 6f);
                body.Move(dir * Mathf.Min(walkSpeed * dt, to.magnitude) + Physics.gravity * dt);
                return;
            }
            transform.Rotate(0, turn * turnSpeed * Mathf.Rad2Deg * dt, 0);
            var wish = transform.forward * move + transform.right * strafe;
            if (wish.sqrMagnitude > 1) wish.Normalize();
            body.Move(wish * walkSpeed * dt + Physics.gravity * dt);
        }
    }
}
