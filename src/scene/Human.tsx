import { useEffect, useMemo, useRef } from 'react'
import { CatmullRomCurve3, Group, MeshStandardMaterial, Vector2, Vector3 } from 'three'
import { HUMAN_HEIGHT } from '../core/focus'
import { useScaledTransform } from '../core/useScaledTransform'
import { smoothstep } from '../core/scaleMath'
import { HAND_LENGTH, HIKER_YAW } from '../data/hikerPose'
import { surfaceDetail } from './surfaceDetail'

type Point = [number, number, number]
const origin = [0, 0, 0] as const
const palette = {
  coat: '#bc552b', yoke: '#df8451', seam: '#712f20', trousers: '#36494a',
  leather: '#47372e', sole: '#242e30', skin: '#b67754', hair: '#392c26',
  pack: '#586c56', strap: '#33473e', brass: '#d3a356',
}

// Connected volumes, shaped in metres. The parent normalizes the model once.
function Volume({ at, scale, mat, tilt = 0, name }: {
  at: Point; scale: Point; mat: MeshStandardMaterial; tilt?: number; name?: string
}) {
  return <mesh name={name} position={at} scale={scale} rotation-z={tilt} material={mat} renderOrder={3}>
    <sphereGeometry args={[1, 24, 16]} />
  </mesh>
}
function Sleeve({ at, length, top, bottom, mat, bend = 0, lean = 0 }: {
  at: Point; length: number; top: number; bottom: number; mat: MeshStandardMaterial; bend?: number; lean?: number
}) {
  return <mesh position={at} rotation={[lean, 0, bend]} material={mat} renderOrder={3}>
    <cylinderGeometry args={[top, bottom, length, 24]} />
  </mesh>
}
const jacket = [
  [.135,.83],[.163,.86],[.164,.93],[.14,1.01],[.153,1.12],[.19,1.26],
  [.192,1.30],[.165,1.34],[.09,1.375],[.072,1.38],
].map(([r,h])=>new Vector2(r,h))

function seam(points: Point[]) {
  return new CatmullRomCurve3(points.map(([x,y,z]) => new Vector3(x,y,z)))
}
const zipper = seam([[0,.855,.115],[0,.93,.119],[0,1.01,.103],[0,1.12,.111],[0,1.26,.138],[0,1.32,.127],[0,1.37,.07]])
const mouth = seam([[-.026,1.472,.094],[0,1.468,.099],[.024,1.472,.094]])
const pockets = [-1,1].map(s => seam([[s*.113,.956,.088],[s*.088,.988,.09],[s*.064,1.017,.094]]))
const straps = [-1,1].map(s => seam([[s*.122,.98,.053],[s*.129,1.12,.075],[s*.119,1.28,.107],[s*.118,1.352,.032],[s*.119,1.347,-.08],[s*.128,1.24,-.157]]))
const packSeams = [-1, 1].map(s => seam([[s * .095, .970, -.201], [s * .131, 1.05, -.202],
  [s * .144, 1.174, -.197], [s * .104, 1.285, -.222]]))
function Cord({ path, radius, mat }: { path: CatmullRomCurve3; radius: number; mat: MeshStandardMaterial }) {
  return <mesh material={mat} renderOrder={3}><tubeGeometry args={[path,18,radius,8,false]} /></mesh>
}

// Index to little finger, front to back. Lengths in hand lengths, from the knuckle.
const fingers = [
  { z: .15, length: .4, width: .047 }, { z: .05, length: .45, width: .049 },
  { z: -.05, length: .42, width: .046 }, { z: -.145, length: .33, width: .041 },
]

// An open, relaxed right hand hanging along the forearm: palm toward the thigh, thumb forward.
function Hand({ skin, cuff }: { skin: MeshStandardMaterial; cuff: MeshStandardMaterial }) {
  return <>
    <group position={[0,.354,-.015]} rotation-x={-.28}>
      <Volume at={[0,-.05,0]} scale={[.130,.120,.115]} mat={skin} />
      <Volume at={[-.005,-.25,.005]} scale={[.075,.15,.215]} mat={skin} />
      {fingers.map(({ z, length, width }) => <group key={z} position={[-.01,-.37,z]} rotation-z={-.12}>
        <Volume at={[0,-length * .5,0]} scale={[width * .9,length * .5,width]} mat={skin} />
        <Volume at={[0,-.03,0]} scale={[width * 1.05,width * 1.1,width * 1.1]} mat={skin} />
      </group>)}
      <group position={[-.025,-.15,.17]} rotation={[-.55,0,-.12]}>
        <Volume at={[0,-.13,0]} scale={[.058,.15,.058]} mat={skin} />
      </group>
    </group>
    <Sleeve at={[0,.595,-.067]} length={.39} top={.227} bottom={.165} mat={cuff} lean={-.28} />
  </>
}

export function Human() {
  const group = useRef<Group>(null)
  const m = useMemo(() => {
    const material = (color: string) => new MeshStandardMaterial({color, roughness: .82, transparent: true})
    return {
      coat: surfaceDetail(material(palette.coat), '#963923', 146, .41, .0011),
      yoke: surfaceDetail(material(palette.yoke), '#ad482a', 92, .32, .001),
      seam: material(palette.seam),
      trousers: surfaceDetail(material(palette.trousers), '#6f7a70', 116, .42, .0012, [1, .53, 1]),
      leather: surfaceDetail(material(palette.leather), '#856244', 91, .36, .0014),
      sole: material(palette.sole), skin: material(palette.skin), hair: material(palette.hair),
      pack: surfaceDetail(material(palette.pack), '#9a9d6c', 86, .42, .0012, [1, .60, 1]),
      strap: material(palette.strap), brass: material(palette.brass),
    }
  }, [])
  const materials = useMemo(() => Object.values(m), [m])
  useEffect(() => () => materials.forEach(material => material.dispose()), [materials])
  // On the way down the hiker lingers until the ant fades in beside the boots, so the view is never empty.
  useScaledTransform(group, materials, origin, HUMAN_HEIGHT, L => smoothstep((L + 1.25) / .5))
  return <group ref={group} name="Human">
    <group scale={1 / HUMAN_HEIGHT} rotation-y={HIKER_YAW}>
      {[-1,1].map((sign, index) => {
        const z = sign*.045
        return <group key={sign}>
          <Volume at={[sign*.102,.044,z+.038]} scale={[.061,.042,.112]} mat={m.sole} name="Sole" />
          <Volume at={[sign*.102,.088,z+.035]} scale={[.059,.057,.106]} mat={m.leather} />
          <Sleeve at={[sign*.101,.129,z]} length={.065} top={.054} bottom={.059} mat={m.leather}/>
          <Volume at={[sign*.102,.128,z+.052]} scale={[.044,.014,.032]} mat={m.brass} />
          <Sleeve at={[sign*.10,.295,z]} length={.40} top={.065} bottom={.047} mat={m.trousers} bend={sign*.018}/>
          <Volume at={[sign*.097,.486,z]} scale={[.067,.073,.068]} mat={m.trousers} />
          <Sleeve at={[sign*.082,.674,z*.55]} length={.388} top={.087} bottom={.064} mat={m.trousers} bend={-sign*.065} lean={-sign*.10}/>
          <Volume at={[sign*.168,1.284,.004]} scale={[.089,.085,.088]} mat={m.yoke} />
          <Sleeve at={[sign*.209,1.184,.018]} length={.22} top={.078} bottom={.060} mat={m.coat} bend={sign*.24} />
          <Volume at={[sign*.235,1.077,.025]} scale={[.063,.065,.063]} mat={m.coat} />
          <Sleeve at={[sign*.237,.987,.054]} length={.206} top={.059} bottom={.044} mat={m.coat} lean={-.28} />
          {/* The hands share the body's materials, so they fade out with it. The left one is mirrored. */}
          <group position={[sign*.236,.845,.084]} scale={[sign*HAND_LENGTH,HAND_LENGTH,HAND_LENGTH]}>
            <Hand skin={m.skin} cuff={m.seam} />
          </group>
          <Cord path={straps[index]!} radius={.017} mat={m.strap} />
          <Volume at={[sign*.13,1.112,.079]} scale={[.023,.016,.012]} mat={m.brass} />
          <Cord path={pockets[index]!} radius={.005} mat={m.seam} />
          <Volume at={[sign*.042,1.524,.092]} scale={[.014,.006,.006]} mat={m.hair} />
          <Volume at={[sign*.04,1.539,.089]} scale={[.021,.006,.008]} mat={m.hair} tilt={sign*.12} />
          <Volume at={[sign*.096,1.505,-.003]} scale={[.020,.031,.019]} mat={m.skin} />
        </group>
      })}
      <Volume at={[0,.84,0]} scale={[.156,.095,.105]} mat={m.trousers} />
      <mesh material={m.coat} scale={[1,1,.71]} renderOrder={3}><latheGeometry args={[jacket,48]} /></mesh>
      <Cord path={zipper} radius={.004} mat={m.seam} />
      <Volume at={[.006,1.314,.13]} scale={[.008,.016,.005]} mat={m.brass} />
      <Sleeve at={[0,1.425,0]} length={.126} top={.056} bottom={.066} mat={m.skin} />
      <Volume at={[0,1.372,.007]} scale={[.091,.046,.082]} mat={m.seam} />
      <Volume at={[0,1.526,-.012]} scale={[.101,.125,.098]} mat={m.hair} />
      <Volume at={[0,1.510,.016]} scale={[.094,.113,.089]} mat={m.skin} />
      <Volume at={[0,1.505,.103]} scale={[.015,.023,.017]} mat={m.skin} />
      <Cord path={mouth} radius={.0028} mat={m.leather} />
      <Volume at={[0,1.599,.024]} scale={[.144,.015,.146]} mat={m.leather} tilt={-.038} />
      <Volume at={[0,1.621,-.009]} scale={[.105,.079,.106]} mat={m.pack} />
      <Sleeve at={[0,1.611,-.006]} length={.022} top={.103} bottom={.105} mat={m.strap} />
      <Volume at={[0,1.14,-.134]} scale={[.163,.243,.105]} mat={m.pack} />
      <Volume at={[0,1.234,-.194]} scale={[.149,.092,.064]} mat={m.strap} />
      {packSeams.map((path, i) => <Cord key={i} path={path} radius={.005} mat={m.strap} />)}
      <Sleeve at={[0,1.356,-.114]} length={.34} top={.051} bottom={.051} mat={m.brass} bend={Math.PI/2}/>
    </group>
  </group>
}
