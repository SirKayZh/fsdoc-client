'use strict';

// 看不见、但页面还活着的标签，决定谁留下、谁卸掉。
// hidden 按最近聚焦排序，下标 0 是刚离开的那个。
// ageMs：离开了多久。
//
// discard：这些下标的页面应卸掉（只留地址和标题）。
// retryMs：多久后再判一次；null 表示不用再看。

function planHibernation(hidden, opts) {
  const graceMs = opts.graceMs;
  const maxHiddenLive = opts.maxHiddenLive;
  const warmHoldMs = opts.warmHoldMs;
  const memoryCritical = !!opts.memoryCritical;

  const discard = [];
  let retryMs = null;
  const sooner = (ms) => {
    if (ms < 0) ms = 0;
    if (retryMs === null || ms < retryMs) retryMs = ms;
  };

  hidden.forEach((tab, i) => {
    // 内存已经告急：看不见的页面全部卸掉，只留眼前这份。
    if (memoryCritical) {
      discard.push(i);
      return;
    }

    const inGrace = tab.ageMs < graceMs;
    if (i === 0) {
      // 刚离开的那份先留着，把未保存的编辑发出去；之后再留一会儿，切回去不用重载。
      if (inGrace) {
        sooner(graceMs - tab.ageMs);
        return;
      }
      if (tab.ageMs >= warmHoldMs) {
        discard.push(i);
        return;
      }
      sooner(warmHoldMs - tab.ageMs);
      return;
    }

    // 更早的：超过宽限，或者同时活着的隐藏页太多，立刻卸掉。
    if (i >= maxHiddenLive || !inGrace) {
      discard.push(i);
      return;
    }
    sooner(graceMs - tab.ageMs);
  });

  return { discard, retryMs };
}

module.exports = { planHibernation };
