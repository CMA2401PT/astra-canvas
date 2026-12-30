import {mkdirSync,writeFileSync} from "node:fs"
import {markers,answers,entrance} from "../welcome/guide.ts"
import {course} from "../isle/course.ts"
const entry={markers:markers.map(([x,y,z,face,lines])=>({x,y,z,face,lines})),course,answers,entrance}
mkdirSync('inputs',{recursive:true})
writeFileSync("inputs/landmarks.json",JSON.stringify(entry,null,2)+"\n")
