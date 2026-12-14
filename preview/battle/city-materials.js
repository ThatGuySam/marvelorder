// Project a floor grid in local building units. Filtering it down to its average
// in the distance avoids glitter and keeps every skyline in one instanced draw.
export function curtainWall(T, slug) {
    const material = new T.MeshStandardMaterial({
        roughness: 0.36,
        metalness: 0.21,
    });
    const copper = slug === "technopolis";
    const neon = slug === "2099";
    material.customProgramCacheKey = () => "facade-" + slug;
    material.onBeforeCompile = (shader) => {
        const varying = "varying vec4 elevation;\n";
        shader.vertexShader =
            varying +
            shader.vertexShader.replace(
                "#include <begin_vertex>",
                `
            #include <begin_vertex>
            float span = abs(normal.x) > .5 ? length(instanceMatrix[2].xyz) : length(instanceMatrix[0].xyz);
            float height = length(instanceMatrix[1].xyz);
            vec2 count = max(vec2(2.),floor(vec2(span,height) * ${
                neon || copper ? "vec2(6.,6.)" : "vec2(13.,11.)"
            }));
            elevation = vec4(uv * count, abs(normal.y), dot(instanceMatrix[3].xz,vec2(1.8,3.7)));
        `
            );
        shader.fragmentShader =
            varying +
            shader.fragmentShader.replace(
                "#include <emissivemap_fragment>",
                `
            #include <emissivemap_fragment>
            vec2 grid = elevation.xy;
            vec2 footprint = fwidth(grid);
            vec2 uvCell = abs(fract(grid)-.5);
            float seed = fract(17.3 * elevation.w);
            vec2 opening = vec2(.34 + .11 * seed,.28 + .12 * seed);
            vec2 aa = clamp(footprint*.45, .01, .18);
            vec2 pane = 1. - smoothstep(opening-aa,opening+aa,uvCell);
            float fade = 1.-smoothstep(.35,1.4,max(footprint.x,footprint.y));
            float mask = mix(4.*opening.x*opening.y,pane.x*pane.y,fade)*(1.-elevation.z);
            vec3 h = fract((floor(grid).xyx + elevation.w) * vec3(.1031,.1030,.0973));
            h += dot(h,h.yzx+33.33);
            float room = fract((h.x+h.y)*h.z);
            float occupied = mix(.12,step(.86,room),fade);
            vec3 reflected = reflect(-normalize(vViewPosition),normal);
            vec3 glass = diffuseColor.rgb * (.21+.24*room*fade) + vec3(.035,.079,.14)*smoothstep(-.35,.35,reflected.y);
            diffuseColor.rgb = mix(diffuseColor.rgb,glass,mask);
            totalEmissiveRadiance += mask*occupied*${
                neon
                    ? "vec3(.18,.62,1.2)"
                    : copper
                    ? "vec3(1.1,.45,.12)"
                    : "vec3(.63,.44,.24)"
            };
        `
            );
    };
    return material;
}

// A tinted outer skin around a solid cut core. The reflected horizon, edge
// highlights and internal bands move with the eye without a transmission pass.
export function gemstone(T, time) {
    const material = new T.MeshStandardMaterial({
        roughness: 0.17,
        metalness: 0.14,
        transparent: true,
        opacity: 0.61,
    });
    material.onBeforeCompile = (shader) => {
        shader.uniforms.gemTime = time;
        const varying = "varying vec3 cutPoint;\n";
        shader.vertexShader =
            varying +
            shader.vertexShader.replace(
                "#include <begin_vertex>",
                `
            #include <begin_vertex>
            cutPoint = position;
        `
            );
        shader.fragmentShader =
            varying +
            "uniform float gemTime;\n" +
            shader.fragmentShader.replace(
                "#include <opaque_fragment>",
                `
            vec3 eye = normalize(vViewPosition);
            vec3 ray = reflect(-eye, normal);
            float rim = pow(1.-max(dot(normal,eye),0.),3.);
            float stripe = dot(cutPoint,vec3(2.5,5.,1.6)) + ray.x*2. + .09*sin(gemTime*1.4);
            float flare = pow(abs(sin(stripe)),28.);
            float sky = smoothstep(-.2,.7,ray.y);
            outgoingLight += vec3(1.,.33,.23)*(.2*flare+.52*rim+.12*sky);
            outgoingLight += vec3(1.,.8,.72)*pow(max(dot(ray,normalize(vec3(-.6,.66,.3))),0.),32.);
            diffuseColor.a += rim*.31 + .09*flare;
            #include <opaque_fragment>
        `
            );
    };
    return material;
}
