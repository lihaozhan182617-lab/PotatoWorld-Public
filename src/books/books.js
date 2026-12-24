/**
 * books.js —— 把一本书的数据变成一个独立的 3D 对象
 *
 * 书籍在书架坐标系中的朝向：
 *   +X 面 = 书脊（朝向观察者）
 *   -X 面 = 书口（纸页）
 *   ±Y 面 = 天头 / 地脚（纸页）
 *   +Z / -Z 面 = 封面与封底
 *
 * 日式装订（默认 coverSide = "left"）：书脊朝外时，封面在观察者左手边 → 封面贴 +Z 面。
 * 西式装订（coverSide = "right"）：封面贴 -Z 面。
 */
import * as THREE from 'three';

const PAPER_COLOR = 0xf2eee6;
const FALLBACK_COVER = 0x8f959e;
const FALLBACK_SPINE = 0x767c86;

/**
 * 让贴图以「cover」方式贴合到指定长宽比的面：
 * 保持图片原始比例，不拉伸；比例不符时居中裁切。
 */
export function fitTexture(tex, faceW, faceH) {
  const img = tex.image;
  if (!img || !img.width || !img.height || !faceW || !faceH) return tex;
  const imgAspect = img.width / img.height;
  const faceAspect = faceW / faceH;
  tex.center.set(0.5, 0.5);
  if (imgAspect > faceAspect) {
    tex.repeat.set(faceAspect / imgAspect, 1);   // 图片更宽 → 左右裁切
  } else {
    tex.repeat.set(1, imgAspect / faceAspect);   // 图片更高 → 上下裁切
  }
  tex.offset.set(0, 0);
  tex.needsUpdate = true;
  return tex;
}

/** 读取一本书的三张贴图；缺失或失败时返回 null，由调用方回退为纯色 */
export async function loadBookTextures(book, loader, anisotropy, onWarn) {
  const sources = { cover: book.cover, spine: book.spine, back: book.backCover };
  const out = { cover: null, spine: null, back: null };
  await Promise.all(
    Object.entries(sources).map(async ([key, url]) => {
      if (!url) {
        onWarn?.(`${book.id} 缺少 ${key} 图片，已用纯色代替`);
        return;
      }
      try {
        const tex = await loader.loadAsync(url);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = anisotropy;
        out[key] = tex;
      } catch (err) {
        onWarn?.(`${book.id} 的 ${key} 图片加载失败：${url}`);
      }
    })
  );
  return out;
}

function faceMaterial(tex, faceW, faceH, fallbackColor) {
  if (!tex) {
    return new THREE.MeshStandardMaterial({ color: fallbackColor, roughness: 0.9, metalness: 0 });
  }
  fitTexture(tex, faceW, faceH);
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0 });
}

/**
 * 创建一本书的 3D 对象。
 * @returns {{group:THREE.Group, mesh:THREE.Mesh, jp:boolean, focusRotY:number}}
 */
export function createBookObject(book, textures) {
  const jp = (book.coverSide || 'left') === 'left';
  const paper = new THREE.MeshStandardMaterial({ color: PAPER_COLOR, roughness: 0.95, metalness: 0 });

  // BoxGeometry 的面顺序：[+X, -X, +Y, -Y, +Z, -Z]
  const materials = [
    faceMaterial(textures.spine, book.depth, book.height, FALLBACK_SPINE),   // +X 书脊
    paper,                                                                  // -X 书口
    paper,                                                                  // +Y 天头
    paper,                                                                  // -Y 地脚
    faceMaterial(jp ? textures.cover : textures.back, book.width, book.height, FALLBACK_COVER),  // +Z
    faceMaterial(jp ? textures.back : textures.cover, book.width, book.height, FALLBACK_COVER),  // -Z
  ];

  const geometry = new THREE.BoxGeometry(book.width, book.height, book.depth);
  const mesh = new THREE.Mesh(geometry, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.bookId = book.id;

  const group = new THREE.Group();
  group.name = book.id;
  group.add(mesh);

  // 被选中时翻面：让封面朝向观察者（+X）
  const focusRotY = jp ? Math.PI / 2 : -Math.PI / 2;
  return { group, mesh, jp, focusRotY };
}
