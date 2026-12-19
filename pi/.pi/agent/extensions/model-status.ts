import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

type ModelLike = { id: string };

const modelIcon = (model: ModelLike): string => {
  const modelName = model.id.toLowerCase();

  if (modelName.includes("sol")) {
    return "✨";
  }

  return "";
};

export default function (pi: ExtensionAPI) {
  const updateStatus = (model: ModelLike | undefined, ctx: ExtensionContext) => {
    ctx.ui.setStatus("active-model", model ? modelIcon(model) : undefined);
  };

  pi.on("session_start", async (_event, ctx) => {
    updateStatus(ctx.model, ctx);
  });

  pi.on("model_select", async (event, ctx) => {
    updateStatus(event.model, ctx);
  });
}
