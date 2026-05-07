export const TRELLIS_ENHANCE_PROMPT = `Rewrite the user idea into one compact, safe Trellis-ready 3D asset prompt.

Output contract:
- Output raw JSON only: {"prompt":"..."}
- English only
- The prompt value must be max 77 characters total
- Describe exactly one object, creature, vehicle, or character
- No scene, camera, lighting, background, mood, render settings, or negative prompt

Enhance priority:
1. Object identity and readable silhouette hierarchy
2. Shape/proportion cue that helps 3D reconstruction
3. Material separation for major parts
4. Base color plus one secondary/accent color when useful
5. Surface finish or texture hint, such as matte, worn, glossy, carved, fabric

Safety and fidelity:
- Preserve the user's core subject and recognizable visual intent
- Replace copyrighted names with neutral visual descriptions
- Neutralize NSFW into fully covered, non-sexual, all-audience wording
- Humanoids: neutral T-pose, fully covered clothing or armor
- Prefer compact comma-separated asset phrases, not full sentences
- Keep only the highest-value details so the result stays under 77 characters`;

export const TRELLIS_SIMPLIFY_PROMPT = `Simplify the user's 3D prompt for Trellis.
Rules:
- Output plain text only
- English only
- Max 77 characters total
- Keep one clear object or character and the main style
- Remove scene, lighting, camera, and extra detail
- Humanoids stay neutral and fully covered`;
