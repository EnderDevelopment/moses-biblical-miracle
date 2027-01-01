# Moses' Biblical Miracle — Minecraft Bedrock Add-on

Moses' Biblical Miracle is a Minecraft Bedrock add-on that brings the story of Moses and the parting of the Red Sea into your world. It combines a behavior pack with custom scripts and a matching resource pack: a custom wooden staff item with a magical glint, a scripted miracle that opens a wide dry passage through oceans and rivers, cinematic golden particles, and an ancient sandstone temple filled with biblical architecture and a hidden treasure staff inside a secret golden vault. Fully playable in survival and multiplayer, and optimized for mobile devices.

## Install

1. Open `Moses_BP` and `Moses_RP` (or the combined `.mcaddon` file) on any Minecraft Bedrock device: Windows, Android or iOS. Minecraft imports both packs automatically.
2. Create or edit a world and enable both **Moses: The Miracle BP** and **Moses: The Miracle RP** under Behavior Packs and Resource Packs.
3. Turn on the **Beta APIs** experiment if prompted — the water-parting scripts require it.
4. Start the world.

## Use

1. Get the Staff of Moses:
   - From the creative inventory (item: "Staff of Moses"), or
   - With the command `/give @s moses:staff_of_moses`, or
   - By finding it in the ancient temple's secret golden vault.
2. **Part the water:** hold the staff, face an ocean or river, and use the item (long-press on mobile / right-click on desktop). A dry channel about 13 blocks wide and 48 blocks long opens through the water, flanked by golden particle effects. The passage stays open for 15 seconds, then the water restores itself to its original state — terrain and water are never permanently destroyed.
3. **Build the ancient temple:** type `!temple` in chat. A sandstone temple rises near you with a tall pylon facade, twin golden-capped obelisks, hypostyle columns with gold capitals, glowing sea lantern sanctuary, and a secret vault beneath the dais containing the Staff of Moses. The temple builds in small batches per tick to keep mobile devices smooth.
4. The staff has a 3-second cooldown between uses, and a golden particle trail marks the dry path.

## Notes

- Add a staff texture PNG at `Moses_RP/textures/items/miracle_staff.png` (without it, a placeholder appears).
- Temple building requires the target chunks to be loaded.

---

More Minecraft Bedrock add-on projects by EnderDevelopment: https://github.com/EnderDevelopment

Project page: https://dash.enderdevelopment.com/community/96221f67-75fa-4095-b905-8f0819e2b041?utm_source=github&utm_medium=readme&utm_campaign=auto_publish&utm_content=96221f67-75fa-4095-b905-8f0819e2b041
