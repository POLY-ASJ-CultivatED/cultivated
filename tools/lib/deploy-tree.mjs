import fs from "node:fs";
import path from "node:path";

/**
 * 把一棵树整份换成另一棵树——中途失败不留半成品。
 *
 * 老做法是「先删光目标目录，再全量拷」：删到一半或拷到一半断了，
 * 目标目录就成了残骸，而它可能正是线上仓库。
 *
 * 这里的做法：先在旁边把新树搭好（stage），搭成了再把旧的挪开、新的挪进去。
 * 搭的过程中目标目录一直完好；挪的那一下只有两次 rename。
 * .git 单独保住，因为历史和钩子都在里面。
 *
 * 参数：
 *   source    源目录（只读，永远不改）
 *   dest      目标目录（可能不存在）
 *   filter    cpSync 的过滤函数，路径给的是 source 侧
 *   prepare   (stage) => void  搭好骨架后补齐目标目录独有的东西（比如上传素材）
 *   afterSwap (dest) => void   换位完成后才能做的事（比如写 CI、装钩子）
 */
export function materializeTree({ source, dest, filter, prepare, afterSwap, log = () => {} }) {
  const parent = path.dirname(dest);
  fs.mkdirSync(parent, { recursive: true });

  const stage = fs.mkdtempSync(path.join(parent, ".ce-stage-"));
  let swapped = false;

  try {
    fs.cpSync(source, stage, filter ? { recursive: true, filter } : { recursive: true });
    if (prepare) prepare(stage);

    if (fs.existsSync(dest)) {
      const backup = dest + ".old-" + Date.now();
      fs.renameSync(dest, backup);
      try {
        fs.renameSync(stage, dest);
      } catch (e) {
        // 新树没放进去就把旧的放回原位，至少还是原来那份
        fs.renameSync(backup, dest);
        throw e;
      }
      const gitDir = path.join(backup, ".git");
      if (fs.existsSync(gitDir)) fs.renameSync(gitDir, path.join(dest, ".git"));
      fs.rmSync(backup, { recursive: true, force: true });
      log("  旧树已替换（.git 保留）");
    } else {
      fs.renameSync(stage, dest);
    }
    swapped = true;
  } catch (e) {
    try {
      fs.rmSync(stage, { recursive: true, force: true });
    } catch {
      /* 清不掉也不该盖住真正的错误 */
    }
    throw e;
  }

  if (afterSwap) afterSwap(dest);
  return { swapped, dest };
}
