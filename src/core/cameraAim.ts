import { Vector3 } from 'three'

/**
 * The point the camera is framing, in world metres, as of the last frame. Written by the
 * camera controls; a flight to an object starts from it, so the view never jumps at take-off.
 */
export const cameraAim = { point: new Vector3(), ready: false }
