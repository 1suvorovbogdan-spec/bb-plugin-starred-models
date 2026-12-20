import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { mount } from "./picker";

export default definePluginApp((app) => {
  app.contentScripts.register({ id: "starred-models", mount });
});
