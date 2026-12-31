// One scene unit is a nominal metre. +Z leads from the palace to the south gate.
// The worker sends *instances*, never a copy of a mesh for every bay or house.
export const RADIUS = 920;
export const HEIGHT = 410;
export const BODY = 116;
export const DECK = 36;
export const surface = {
    stone: 0, house: 1, palace: 2, brass: 3, bronze: 4, recess: 5, roof: 6,
    slate: 7, grass: 8, water: 9, walk: 10, fabric: 11, gold: 12, leaf: 13,
    iron: 14, lamp: 15, stair: 16, bark: 17, bloom: 18, seal: 19,
};
const { sin, cos, PI, sqrt } = Math;
const tau = 2 * PI;

export function randomStream(seed) {
    return () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

export function plan() {
    const random = randomStream(191915);
    const range = (lo, hi) => lo + (hi - lo) * random();
    const pick = (list) => list[Math.floor(random() * list.length)];
    const batches = Object.create(null), solids = [], trees = [];
    let x0 = 0, z0 = 0, heading = 0, c = 1, s = 0;
    const counts = { gates: 0, homes: 0, precincts: 0, domes: 0, trees: 0 };
    // Local building coordinates keep roads, courts and their decoration aligned.
    function place(x, z, angle, build) {
        const ox = x0, oz = z0, a = heading, co = c, si = s;
        x0 += c*x + s*z;
        z0 += c*z - s*x;
        heading += angle;
        c = cos(heading);
        s = sin(heading);
        build();
        x0 = ox; z0 = oz; heading = a; c = co; s = si;
    }
    function around(n, distance, fn, start = 0) {
        for (let i = 0; i < n; i++) {
            const a = start + tau*i/n;
            place(distance*sin(a), distance*cos(a), a, () => fn(i));
        }
    }
    function part(shape, mat, x, y, z, w, h, d, yaw = 0, variant = random()) {
        (batches[shape] ??= []).push(
            x0+c*x+s*z, y+h/2, z0+c*z-s*x, heading+yaw,
            w,h,d,mat+variant*.95
        );
    }
    const box = (...a) => part("block", ...a);
    const round = (mat, x,y,z,r,h) => part("drum",mat,x,y,z,2*r,h,2*r);
    const occlude = (x,z,w,d,top) =>
        solids.push(x0+c*x+s*z,z0+c*z-s*x, w/2,d/2,c,s,top);
    function tree(x,z,h,kind = 0,y = 0) {
        const width = h * (kind === 1 ? .79 : kind===2 ? 1.05 : range(.88,1.23));
        const wx = x0+c*x+s*z, wz = z0+c*z-s*x;
        trees.push(wx,y,wz,h,width,kind,random(),random());
        if (h > 6) occlude(x,z,kind===2? h*.16 : width*.61, kind===2 ? h*.16 : width*.61, y+h*.76);
        counts.trees++;
    }
    // Each arcade bay is a continuous vault pierced through its full depth.
    function arcade(x,y,z,span,h,depth,bays,angle = 0) {
        place(x,z,angle,()=>{
            const width = span/bays;
            for (let i=0;i<bays;i++) {
                const u = (i-(bays-1)*.5)*width;
                part("arch",surface.stone,u,y,0,width,h,depth);
                box(surface.stone,u-width*.5,y,0,width*.27,h*.105,depth+.7);
                box(surface.brass,u-width*.5,y+h*.61,0,width*.23,h*.033,depth+.32);
            }
            box(surface.stone,0,y+h-.05,0,span+.6,.9,depth+1.2);
            box(surface.brass,0,y+h+.8,0,span+1,.28,depth+1.5);
        });
    }
    function hall(x,z,r,rot = 0) {
        counts.domes++;
        place(x,z,rot,()=>{
            const w = r*2.55, e = r*.68;
            box(surface.stone,0,0,0,w+6,3,w+6);
            box(surface.house,0,3,0,w-5,e,w-5);
            around(4,w/2,()=>arcade(0,3,0,w+1,e+1,2.6,7));
            box(surface.stone,0,e+5,0,w+4,1.65,w+4);
            box(surface.roof,0,e+6.6,0,w+2,1,w+2);
            round(surface.recess,0,e+7,0,r*1.04,5);
            round(surface.brass,0,e+7,0,r*1.12,1);
            around(28,r*1.03,()=>box(surface.stone,0,e+7,0,1.5,5,1.5));
            round(surface.stone,0,e+11,0,r*1.1,1.4);
            round(surface.brass,0,e+12.4,0,r*1.08,.75);
            part("dome",surface.bronze,0,e+13,0,2*r,r*.68,2*r);
            round(surface.gold,0,e+12+r*.68,0,r*.11,2.8);
            occlude(0,0,w,w,e+7);
            occlude(0,0,1.65*r,1.65*r,1.3*r+12);
        });
    }

    // The large monolith and all four landings share a single stepped podium.
    function stairway(x,y,z,w,rise,run,n,balustrade = true) {
        for(let i=0;i<n;i++) {
            box(surface.stair,x,y,z-(i+.5)*run/n,w,(i+1)*rise/n,run/n+.04);
        }
        if (balustrade) for(const side of [-1,1]) {
            for(let i=0;i<6;i++) {
                const u = x+side*(w/2+1.1);
                box(surface.stone,u,y,z-(i+.5)*run/6,2.8,rise*(i+1)/6+1.4,run/6+.04);
                box(surface.brass,u,y+rise*(i+1)/6+1.4,z-(i+.5)*run/6,2.65,.26,run/6);
            }
        }
    }
    function pool(x,z,w,d,y=0) {
        box(surface.brass,x,y,z,w+1.2,.56,d+1.2);
        box(surface.recess,x,y+.55,z,w,.23,d);
        box(surface.water,x,y+.79,z,w-.82,.09,d-.82);
    }
    function memorial(x,z) {
        place(x,z,0,()=>{
            for(let i=0;i<4;i++)
                box(surface.stone,0,i*.55,0,14-i*2,.58,14-i*2);
            box(surface.bronze,0,2.2,0,5.8,6,5.8);
            box(surface.brass,0,8,0,7,.55,7);
            part("jewel",surface.gold,0,8.55,0,5.6,10.8,5.6);
        });
    }
    function citadel() {
        for(let i=0;i<3;i++) {
            const radius = 166-i*18, y=i*10;
            round(surface.stone,0,y,0,radius,9.5);
            round(surface.brass,0,y+9.4,0,radius+1.2,.7);
            round(surface.walk,0,y+10,0,radius+.7,.68);
            occlude(0,0,1.64*radius,1.64*radius,y+10);
        }
        round(surface.stone,0,30,0,122,6);
        round(surface.gold,0,35.4,0,122.5,.6);
        around(4,0,()=>{
            for (let i=0;i<3;i++) {
                box(surface.stone,0,0,143-18*i,96,10*(i+1)+.7,72);
                stairway(0,10*i,197-18*i,55-i*4,10.7,18.2,24);
                for (const side of [-1,1]) {
                    box(surface.stone,side*38,10*i,182-18*i,14,10.7,15);
                    tree(side*38,182-18*i,15,2,10*(i+1)+.7);
                }
            }
            stairway(0,30,143,40,6.1,21.4,15);
            box(surface.recess,0,DECK,96,28,23,14);
            box(surface.stone,0,DECK+22.85,96,35,2.5,15.2);
            arcade(0,DECK,103,32,22,4,3);
            for(const side of [-1,1]) {
                pool(side*25,112,4,18,DECK);
                part("pillar",surface.stone,side*23,DECK,99,3,30,3);
                box(surface.gold,side*23,DECK+28,99,3.4,2.4,3.4);
            }
        });

        part("tower",surface.palace,0,DECK,0,BODY,HEIGHT-DECK,BODY);
        occlude(0,0,BODY*.91,BODY*.91,HEIGHT);
        around(16,0,(i)=>{
            if(i%4) part("root",surface.stone,0,DECK,0,1,1,1);
        });
        // Gilded channels follow the taper all the way down into the entry.
        part("inlay",surface.recess,0,DECK,0,17,1,1);
        for (const side of [-1,1]) {
            part("fillet",surface.gold,side*7.2,DECK,0,2.4,1,1);
            part("fillet",surface.brass,side*4.8,DECK,0,.64,1,1);
        }
        part("fillet",surface.brass,0,DECK,0,1.4,1,1);
        const level = 343;
        for (const [i,w,h,d,m] of [[0,37,68,8,surface.brass],[1,32,60,8,surface.gold],[2,27,53,8,surface.recess],[3,23,47,7,surface.gold]]) {
            part("lozenge",m,0,level-h*.5,58+i*2.4,w,h,d);
        }
        part("jewel",surface.seal,0,level-19,69,19,38,11);
        round(surface.brass,0,HEIGHT-.65,0,50,1.2);
        round(surface.roof,0,HEIGHT+.54,0,48.5,.6);
        round(surface.stone,0,HEIGHT+1.1,0,42,.42);
        round(surface.brass,0,HEIGHT+1.5,0,19,.3);
        round(surface.slate,0,HEIGHT+1.77,0,17.9,.32);
        around(16,34,()=>box(surface.brass,0,HEIGHT+1.55,0,.8,.2,28));
    }
    function gardens() {
        box(surface.walk,0,-.65,0,610,.62,610);
        for (const i of [-1,1]) {
            for (const j of [-1,1]) {
                hall(i*226,j*227,29,j<0?0:PI);
                place(i*122,j*233,j<0?PI:0,()=>{
                    box(surface.grass,0,0,0,116,.64,83);
                    for(const side of [-1,1]) {
                        box(surface.walk,0,.6,side*34,110,.28,5.5);
                        box(surface.walk,side*48,.6,0,5.5,.28,64);
                        box(surface.leaf,0,.7,side*28,89,1.9,2.2);
                        box(surface.leaf,side*43,.7,0,2.2,1.9,57);
                        for(let k=-3;k<=3;k++) tree(k*15.5,side*38,range(12,19),2,.7);
                        for(let k=-2;k<=2;k++) tree(side*53,k*13,range(9,14),pick([0,3]),.7);
                    }
                    pool(0,0,72,38,.64);
                    if(j<0) memorial(0,0);
                    else {
                        round(surface.stone,0,1,0,11,2);
                        round(surface.brass,0,3,0,9,1.1);
                        part("jewel",surface.seal,0,4,0,5,9,5);
                    }
                });
                arcade(i*150,0,j*292,197,15,9,19);
                arcade(i*290,0,j*151,198,15,9,19,PI/2);
                place(i*229,j*118,0,()=>{
                    box(surface.grass,0,0,0,82,1,118);
                    for(let k=0;k<5;k++) {
                        box(surface.leaf,0,1,k*21-42,71,2,5);
                        for (let l=-2;l<=2;l++)
                            tree(l*14,k*21-42,range(10,22),pick([0,1,3]),2);
                    }
                });
            }
        }
        // Traces of the World Tree in the rear sanctuary.
        round(surface.stone,0,0,-238,37,1.2);
        round(surface.brass,0,1.2,-238,33,1.1);
        round(surface.grass,0,2.3,-238,31,1.1);
        part("trunk",surface.bark,0,3.4,-238,1,1,1);
        for(let i=0;i<38;i++) {
            const a=i*2.4, r=35*sqrt((i+.5)/38);
            tree(sin(a)*r,cos(a)*r-238,range(17,29),3,51-r*.53+range(-4,4));
        }
        around(4,0,(index)=>{
            const front = !index;
            const start = index===2?303:198;
            const end = RADIUS+76, length = end-start;
            const width = front ? 44:29;
            box(surface.walk,0,-.21,(start+end)/2,width,.4,length);
            for (const direction of [-1,1]) {
                for(const line of [width/2-1.2,width/2-3.6]) {
                    box(surface.brass,line*direction,.19,(start+end)/2,.46,.056,length);
                }
                if(index!==2) for (let t=0;t<2;t++)
                    pool(direction*34,242+t*33,9,27);
            }
            for (let k=0;k<7;k++) {
                const z=311+k*81;
                if(front) {
                    round(surface.brass,0,.2,z,8,.12);
                    round(surface.walk,0,.31,z,7,.1);
                    box(surface.brass,0,.4,z,6.6,.14,6.6,PI/4);
                }
                for(const direction of [-1,1]) {
                    const offset = front ? 36:22;
                    if(front || k%2===0) pool(direction*offset,z+34,front?14:8,63);
                    else box(surface.grass,direction*offset,0,z+34,9,.6,64);
                    box(surface.leaf,direction*(offset+10),0,z+34,3.6,2.1,62);
                    for(let t=0;t<5;t++) {
                        tree(direction*(offset+11),z+t*13+6,range(16,23),2);
                        if(front) tree(direction*25,z+t*13+6,range(10,16),2);
                    }
                    box(surface.stone,direction*(width*.5+2),0,z,3,4.5,3);
                    box(surface.gold,direction*(width*.5+2),4.5,z,3.3,.5,3.3);
                    box(surface.lamp,direction*(width*.5+2),5,z,1.5,3,1.5);
                }
            }
        });
    }
function residence(x,z,w,d,base,storeys,style) {
        counts.homes++;
        const h = storeys*4.5;
        const top = base+h;
        part("block",surface.house,x,base,z,w,h,d,0,style);
        occlude(x,z,w,d,top);
        box(surface.stone,x,top-.48,z,w+1.3,.81,d+1.3);
        box(surface.roof,x,top+.33,z,w-.95,.14,d-.95);
        // Small overhangs, roof wells and a varied upper floor protect the silhouette at street scale.
        if (random() < .56) {
            for (const sign of [-1,1]) {
                box(surface.stone,x,top+.33,z+sign*(d-.35)/2,w,.86,.52);
                box(surface.stone,x+sign*(w-.35)/2,top+.33,z,.52,.86,d);
            }
        }
        const type = random();
        if (type<.4 && Math.min(w,d)>11) {
            const a = w*range(.4,.7), b=d*range(.38,.68);
            const offX = x+(w-a)*range(-.38,.38);
            const offZ = z+(d-b)*range(-.38,.38);
            const rise=pick([4.5,4.5,9]);
            part("block",surface.house,offX,top+.45,offZ,a,rise,b,0,style);
            occlude(offX,offZ,a,b,top+rise+.45);
            box(surface.stone,offX,top+rise+.45,offZ,a+.6,.57,b+.6);
            box(surface.slate,offX,top+rise+1.02,offZ,a-1.2,.14,b-1.2);
        } else if(type<.84) {
            const mat = pick([surface.stone,surface.slate,surface.brass]);
            for(let k=0;k<3;k++) {
                box(mat, x+w*(k-1)*.175,top+.47,z,d>12?2:1.7,range(.48,1.6),d*.38);
            }
        } else if(type>.92) {
            box(surface.grass,x,top+.45,z,w*.8,.65,d*.8);
            tree(x,z,range(5,8),3,top+1.1);
        }
    }
    function precinct(w,d) {
        counts.precincts++;
        const scale=pick([2,2,3,3,3,4,4,5]);
        const style = random();
        const edgeX = w*range(.18,.28), edgeZ = d*range(.17,.28);
        const isGarden = random()<.16;
        const height = () => Math.max(1,scale+pick([-1,0,0,0,1,2]));
        const under = .38;
        box(surface.walk,0,-.1,0,w+3,.48,d+3);
        box(surface.grass,0,under,0,w-edgeX*1.76,.32,d-edgeZ*1.76);
        for(const side of [-1,1]) {
            const u=(w-edgeX)*.5;
            if(!isGarden || side<0) {
                const split=random()<.58;
                const cut = d*range(.29,.61);
                residence(side*u,(split?cut-d:0)*.5,edgeX,split?cut-1:d,under,height(),style);
                if(split) residence(side*u,cut*.5,edgeX-1.25,d-cut-1,under,height(),style);
            } else {
                arcade(u,under,0,d,10,4,Math.round(d/9),PI/2);
            }
            const gap = w-2*edgeX;
            if(side<0 || random()<.67) {
                const len = gap*(side<0?.985:.76);
                residence((gap-len)*range(-.41,.41),side*(d-edgeZ)*.5,len,edgeZ,under,height(),style);
            } else {
                for(let j=-1;j<=1;j++)
                    tree(j*gap*.32,side*(d-edgeZ)*.5,range(10,17),pick([1,2]));
            }
        }
        if (isGarden) {
            pool(0,0,(w-2*edgeX)*.53,(d-2*edgeZ)*.63,.8);
        } else if (random()<.35) {
            const width = Math.min(w-2*edgeX,d-2*edgeZ)*.5;
            round(surface.stone,0,.6,0,width*.5,6);
            part("dome",surface.bronze,0,6.55,0,width,range(4,9),width);
        }
        for(let k=0;k<8;k++) {
            const x = (random()-.5)*(w-2*edgeX-6);
            const z = (random()-.5)*(d-2*edgeZ-6);
            if(Math.abs(x)>(w-2*edgeX)*.25 || Math.abs(z)>(d-2*edgeZ)*.25)
                tree(x,z,range(8,20),pick([0,0,1,2,3]),.7);
        }
    }
    function streets() {
        // Stagger the four sets of cross streets and split at different
        // frontages. Leave the central cruciform and all gate sightlines open.
        around(4,0,(q)=>{
            let z= q===3?60:42;
            while (z<820) {
                const depth = z<305 ? (310-z)/Math.ceil((310-z)/118) :
                    Math.min(range(76,137),852-z);
                const back = z+depth;
                const limit = sqrt(Math.max(0,856**2-back**2));
                let left = z<305?310:q===0?60:42;
                const cross = Math.max(0,limit-left);
                const n=Math.max(0,Math.round(cross/range(91,127)));
                for(let i=0;i<n;i++) {
                    const span=(limit-left)/(n-i)*(i===n-1?1:range(.85,1.13));
                    const angle = range(-.054,.054);
                    const gap = range(10,16)+Math.abs(angle)*Math.max(depth,span);
                    const w = span-gap, d=depth-gap;
                    place(left+span*.5,z+depth*.5,angle,()=>{
                        if (Math.min(w,d)>65 && random()<.086) {
                            hall(0,0,Math.min(w,d)*.255);
                            for (const side of [-1,1])
                                for (let i=-2;i<=2;i++) tree(side*w*.44,i*d*.177,range(12,20),2);
                        } else if(Math.min(w,d)>36) precinct(w,d);
                        else if(Math.min(w,d)>8) residence(0,0,w,d,0,3,random());
                        for (let t=0;t<5;t++) {
                            if (random()<.6) tree((t-2)*span*.19,depth*.5-4,range(10,16),pick([0,2,3]));
                        }
                    });
                    left+=span;
                }
                // The slivers between rectilinear streets and the curved
                // battlements make good sites for walled gardens and villas.
                for(let k=0;k<Math.floor(depth/28);k++) {
                    const v=z+15+k*28;
                    const edge=sqrt(Math.max(0,858**2-(v+13)**2));
                    const remain=edge-left;
                    if(remain>34) {
                        const count=Math.ceil(remain/54);
                        for(let j=0;j<count;j++) {
                            const w=remain/count;
                            residence(left+(j+.5)*w,v,w-9,range(15,22),0,pick([2,3,4]),random());
                        }
                    }
                    if(remain>10) tree(edge-3,v,range(14,24),pick([0,1]));
                }
                z=back;
            }
        });
        around(132,877,i=>{
            if(i%33===0) return;
            for(let k=0;k<9;k++)
                tree(range(-19,19),range(-10,12),range(8,22),pick([0,0,1,1,2,3]));
        });
    }

    function pennant(x,y,z,w,h) {
        box(surface.fabric,x,y,z,w,h,.6);
        box(surface.gold,x,y+h,z,w+1,.68,1);
        for(const side of [-1,1]) box(surface.brass,x+side*w*.46,y,z+.34,.19,h,.18);
        part("lozenge",surface.brass,x,y+h*.48,z+.41,w*.82,w*1.25,.32);
        part("lozenge",surface.fabric,x,y+h*.48+.95,z+.63,w*.55,w*.92,.3);
    }
    function gate(main) {
        counts.gates++;
        const w=main?44:32, height=main?84:69;
        part("arch",surface.stone,0,-2,0,w,height*.85,37);
        part("arch",surface.brass,0,-2,0,w-1,height*.84,38);
        box(surface.stone,0,height*.82,0,w+8,height*.13,39);
        box(surface.brass,0,height*.95,0,w+9,1,42);
        box(surface.roof,0,height*.95+1,0,w-1,2,26);
        for(const side of [-1,1]) {
            const offset=side*(w/2+12);
            box(surface.stone,offset,-5,0,26,height+5,46);
            occlude(offset,0,26,46,height);
            box(surface.brass,offset,height-3,0,27,1,47);
            box(surface.stone,offset,height,0,29,2,49);
            box(surface.slate,offset,height+2,0,24,.5,42);
            for(const sign of [-1,1]) {
                box(surface.stone,offset+side*8,-4,sign*23,6,height+10,9);
                box(surface.brass,offset+side*8,height+5,sign*23,6.5,1.4,9.5);
                place(offset,sign*23,sign<0?PI:0,()=>{
                    pennant(0,height*.29,.6,7,height*.51);
                    for(const d of [-1,1])
                        box(surface.stone,d*9,-4,1,3,height+6,3.5);
                });
            }
        }
    }
    function walls() {
        // Separate curtain-wall runs stop on either side of each through gate.
        const segments = 96, span=2*RADIUS*Math.tan(PI/segments);
        around(segments,RADIUS,i=>{
            const gateIndex=i%24===0;
            const flanking=i%24===23 || i%24===1;
            if(gateIndex) {
                gate(i===0);
                return;
            }
            const length=span+(flanking?-9:.7);
            const delta=flanking?(i%24===1?4.8:-4.8):0;
            box(surface.stone,delta,-6,0,length,48,15);
            occlude(delta,0,length,15,42);
            box(surface.stone,delta,-6,0,length,16,19);
            box(surface.recess,delta,36,0,length,2,16);
            box(surface.stone,delta,38,0,length+1,4.6,18);
            box(surface.brass,delta,42.6,0,length+1,.68,18.5);
            for (const side of [-1,1]) {
                box(surface.stone,delta,43,side*7.6,length,2,2.8);
                for(let k=-3;k<=3;k++) {
                    box(surface.stone,delta+length*k/7,45,side*7.65,4,2.8,3);
                    box(surface.stone,delta+length*k/7,11,side*7.65,1.76,24,1.44);
                }
            }
            if(i%3===0 || flanking) {
                const w=i%6===0?31:19, h=i%6===0?64:53;
                box(surface.stone,0,-6,0,w,h+6,26);
                occlude(0,0,w,26,h);
                box(surface.brass,0,h-.66,0,w+2,1.25,28);
                box(surface.stone,0,h+.55,0,w+3,1.5,29);
                box(surface.roof,0,h+2,0,w-3,.3,23);
                for (let sign of [-1,1]) {
                    box(surface.stone,sign*w*.4,-4,13,w*.26,h+7,7);
                    box(surface.recess,sign*w*.18,h-12,13,1.65,7,1);
                }
                if(i%6===0) pennant(0,19,13.8,7,25);
            }
        });
    }
    citadel();
    gardens();
    streets();
    walls();
    return {
        batches: Object.fromEntries(Object.entries(batches).map(([key, values]) => [key, new Float32Array(values)])),
        trees: new Float32Array(trees), solids: new Float32Array(solids), counts,
    };
}
