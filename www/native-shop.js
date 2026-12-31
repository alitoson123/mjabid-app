(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // node_modules/@capacitor/core/dist/index.js
  var createCapacitorPlatforms, initPlatforms, CapacitorPlatforms, addPlatform, setPlatform, ExceptionCode, CapacitorException, getPlatformId, createCapacitor, initCapacitorGlobal, Capacitor, registerPlugin, Plugins, WebPlugin, encode, decode, CapacitorCookiesPluginWeb, CapacitorCookies, readBlobAsBase64, normalizeHttpHeaders, buildUrlParams, buildRequestInit, CapacitorHttpPluginWeb, CapacitorHttp;
  var init_dist = __esm({
    "node_modules/@capacitor/core/dist/index.js"() {
      createCapacitorPlatforms = (win) => {
        const defaultPlatformMap = /* @__PURE__ */ new Map();
        defaultPlatformMap.set("web", { name: "web" });
        const capPlatforms = win.CapacitorPlatforms || {
          currentPlatform: { name: "web" },
          platforms: defaultPlatformMap
        };
        const addPlatform2 = (name, platform2) => {
          capPlatforms.platforms.set(name, platform2);
        };
        const setPlatform2 = (name) => {
          if (capPlatforms.platforms.has(name)) {
            capPlatforms.currentPlatform = capPlatforms.platforms.get(name);
          }
        };
        capPlatforms.addPlatform = addPlatform2;
        capPlatforms.setPlatform = setPlatform2;
        return capPlatforms;
      };
      initPlatforms = (win) => win.CapacitorPlatforms = createCapacitorPlatforms(win);
      CapacitorPlatforms = /* @__PURE__ */ initPlatforms(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
      addPlatform = CapacitorPlatforms.addPlatform;
      setPlatform = CapacitorPlatforms.setPlatform;
      (function(ExceptionCode2) {
        ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
        ExceptionCode2["Unavailable"] = "UNAVAILABLE";
      })(ExceptionCode || (ExceptionCode = {}));
      CapacitorException = class extends Error {
        constructor(message, code, data) {
          super(message);
          this.message = message;
          this.code = code;
          this.data = data;
        }
      };
      getPlatformId = (win) => {
        var _a, _b;
        if (win === null || win === void 0 ? void 0 : win.androidBridge) {
          return "android";
        } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
          return "ios";
        } else {
          return "web";
        }
      };
      createCapacitor = (win) => {
        var _a, _b, _c, _d, _e;
        const capCustomPlatform = win.CapacitorCustomPlatform || null;
        const cap = win.Capacitor || {};
        const Plugins2 = cap.Plugins = cap.Plugins || {};
        const capPlatforms = win.CapacitorPlatforms;
        const defaultGetPlatform = () => {
          return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
        };
        const getPlatform = ((_a = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _a === void 0 ? void 0 : _a.getPlatform) || defaultGetPlatform;
        const defaultIsNativePlatform = () => getPlatform() !== "web";
        const isNativePlatform = ((_b = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _b === void 0 ? void 0 : _b.isNativePlatform) || defaultIsNativePlatform;
        const defaultIsPluginAvailable = (pluginName) => {
          const plugin = registeredPlugins.get(pluginName);
          if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
            return true;
          }
          if (getPluginHeader(pluginName)) {
            return true;
          }
          return false;
        };
        const isPluginAvailable = ((_c = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _c === void 0 ? void 0 : _c.isPluginAvailable) || defaultIsPluginAvailable;
        const defaultGetPluginHeader = (pluginName) => {
          var _a2;
          return (_a2 = cap.PluginHeaders) === null || _a2 === void 0 ? void 0 : _a2.find((h) => h.name === pluginName);
        };
        const getPluginHeader = ((_d = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _d === void 0 ? void 0 : _d.getPluginHeader) || defaultGetPluginHeader;
        const handleError = (err) => win.console.error(err);
        const pluginMethodNoop = (_target, prop, pluginName) => {
          return Promise.reject(`${pluginName} does not have an implementation of "${prop}".`);
        };
        const registeredPlugins = /* @__PURE__ */ new Map();
        const defaultRegisterPlugin = (pluginName, jsImplementations = {}) => {
          const registeredPlugin = registeredPlugins.get(pluginName);
          if (registeredPlugin) {
            console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
            return registeredPlugin.proxy;
          }
          const platform2 = getPlatform();
          const pluginHeader = getPluginHeader(pluginName);
          let jsImplementation;
          const loadPluginImplementation = async () => {
            if (!jsImplementation && platform2 in jsImplementations) {
              jsImplementation = typeof jsImplementations[platform2] === "function" ? jsImplementation = await jsImplementations[platform2]() : jsImplementation = jsImplementations[platform2];
            } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
              jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
            }
            return jsImplementation;
          };
          const createPluginMethod = (impl, prop) => {
            var _a2, _b2;
            if (pluginHeader) {
              const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
              if (methodHeader) {
                if (methodHeader.rtype === "promise") {
                  return (options) => cap.nativePromise(pluginName, prop.toString(), options);
                } else {
                  return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
                }
              } else if (impl) {
                return (_a2 = impl[prop]) === null || _a2 === void 0 ? void 0 : _a2.bind(impl);
              }
            } else if (impl) {
              return (_b2 = impl[prop]) === null || _b2 === void 0 ? void 0 : _b2.bind(impl);
            } else {
              throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform2}`, ExceptionCode.Unimplemented);
            }
          };
          const createPluginMethodWrapper = (prop) => {
            let remove;
            const wrapper = (...args) => {
              const p = loadPluginImplementation().then((impl) => {
                const fn = createPluginMethod(impl, prop);
                if (fn) {
                  const p2 = fn(...args);
                  remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
                  return p2;
                } else {
                  throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform2}`, ExceptionCode.Unimplemented);
                }
              });
              if (prop === "addListener") {
                p.remove = async () => remove();
              }
              return p;
            };
            wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
            Object.defineProperty(wrapper, "name", {
              value: prop,
              writable: false,
              configurable: false
            });
            return wrapper;
          };
          const addListener = createPluginMethodWrapper("addListener");
          const removeListener = createPluginMethodWrapper("removeListener");
          const addListenerNative = (eventName, callback) => {
            const call = addListener({ eventName }, callback);
            const remove = async () => {
              const callbackId = await call;
              removeListener({
                eventName,
                callbackId
              }, callback);
            };
            const p = new Promise((resolve) => call.then(() => resolve({ remove })));
            p.remove = async () => {
              console.warn(`Using addListener() without 'await' is deprecated.`);
              await remove();
            };
            return p;
          };
          const proxy = new Proxy({}, {
            get(_, prop) {
              switch (prop) {
                // https://github.com/facebook/react/issues/20030
                case "$$typeof":
                  return void 0;
                case "toJSON":
                  return () => ({});
                case "addListener":
                  return pluginHeader ? addListenerNative : addListener;
                case "removeListener":
                  return removeListener;
                default:
                  return createPluginMethodWrapper(prop);
              }
            }
          });
          Plugins2[pluginName] = proxy;
          registeredPlugins.set(pluginName, {
            name: pluginName,
            proxy,
            platforms: /* @__PURE__ */ new Set([
              ...Object.keys(jsImplementations),
              ...pluginHeader ? [platform2] : []
            ])
          });
          return proxy;
        };
        const registerPlugin2 = ((_e = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _e === void 0 ? void 0 : _e.registerPlugin) || defaultRegisterPlugin;
        if (!cap.convertFileSrc) {
          cap.convertFileSrc = (filePath) => filePath;
        }
        cap.getPlatform = getPlatform;
        cap.handleError = handleError;
        cap.isNativePlatform = isNativePlatform;
        cap.isPluginAvailable = isPluginAvailable;
        cap.pluginMethodNoop = pluginMethodNoop;
        cap.registerPlugin = registerPlugin2;
        cap.Exception = CapacitorException;
        cap.DEBUG = !!cap.DEBUG;
        cap.isLoggingEnabled = !!cap.isLoggingEnabled;
        cap.platform = cap.getPlatform();
        cap.isNative = cap.isNativePlatform();
        return cap;
      };
      initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
      Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
      registerPlugin = Capacitor.registerPlugin;
      Plugins = Capacitor.Plugins;
      WebPlugin = class {
        constructor(config) {
          this.listeners = {};
          this.retainedEventArguments = {};
          this.windowListeners = {};
          if (config) {
            console.warn(`Capacitor WebPlugin "${config.name}" config object was deprecated in v3 and will be removed in v4.`);
            this.config = config;
          }
        }
        addListener(eventName, listenerFunc) {
          let firstListener = false;
          const listeners = this.listeners[eventName];
          if (!listeners) {
            this.listeners[eventName] = [];
            firstListener = true;
          }
          this.listeners[eventName].push(listenerFunc);
          const windowListener = this.windowListeners[eventName];
          if (windowListener && !windowListener.registered) {
            this.addWindowListener(windowListener);
          }
          if (firstListener) {
            this.sendRetainedArgumentsForEvent(eventName);
          }
          const remove = async () => this.removeListener(eventName, listenerFunc);
          const p = Promise.resolve({ remove });
          return p;
        }
        async removeAllListeners() {
          this.listeners = {};
          for (const listener in this.windowListeners) {
            this.removeWindowListener(this.windowListeners[listener]);
          }
          this.windowListeners = {};
        }
        notifyListeners(eventName, data, retainUntilConsumed) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            if (retainUntilConsumed) {
              let args = this.retainedEventArguments[eventName];
              if (!args) {
                args = [];
              }
              args.push(data);
              this.retainedEventArguments[eventName] = args;
            }
            return;
          }
          listeners.forEach((listener) => listener(data));
        }
        hasListeners(eventName) {
          return !!this.listeners[eventName].length;
        }
        registerWindowListener(windowEventName, pluginEventName) {
          this.windowListeners[pluginEventName] = {
            registered: false,
            windowEventName,
            pluginEventName,
            handler: (event) => {
              this.notifyListeners(pluginEventName, event);
            }
          };
        }
        unimplemented(msg = "not implemented") {
          return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
        }
        unavailable(msg = "not available") {
          return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
        }
        async removeListener(eventName, listenerFunc) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            return;
          }
          const index = listeners.indexOf(listenerFunc);
          this.listeners[eventName].splice(index, 1);
          if (!this.listeners[eventName].length) {
            this.removeWindowListener(this.windowListeners[eventName]);
          }
        }
        addWindowListener(handle) {
          window.addEventListener(handle.windowEventName, handle.handler);
          handle.registered = true;
        }
        removeWindowListener(handle) {
          if (!handle) {
            return;
          }
          window.removeEventListener(handle.windowEventName, handle.handler);
          handle.registered = false;
        }
        sendRetainedArgumentsForEvent(eventName) {
          const args = this.retainedEventArguments[eventName];
          if (!args) {
            return;
          }
          delete this.retainedEventArguments[eventName];
          args.forEach((arg) => {
            this.notifyListeners(eventName, arg);
          });
        }
      };
      encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
      decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
      CapacitorCookiesPluginWeb = class extends WebPlugin {
        async getCookies() {
          const cookies = document.cookie;
          const cookieMap = {};
          cookies.split(";").forEach((cookie) => {
            if (cookie.length <= 0)
              return;
            let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
            key = decode(key).trim();
            value = decode(value).trim();
            cookieMap[key] = value;
          });
          return cookieMap;
        }
        async setCookie(options) {
          try {
            const encodedKey = encode(options.key);
            const encodedValue = encode(options.value);
            const expires = `; expires=${(options.expires || "").replace("expires=", "")}`;
            const path = (options.path || "/").replace("path=", "");
            const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
            document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async deleteCookie(options) {
          try {
            document.cookie = `${options.key}=; Max-Age=0`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearCookies() {
          try {
            const cookies = document.cookie.split(";") || [];
            for (const cookie of cookies) {
              document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
            }
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearAllCookies() {
          try {
            await this.clearCookies();
          } catch (error) {
            return Promise.reject(error);
          }
        }
      };
      CapacitorCookies = registerPlugin("CapacitorCookies", {
        web: () => new CapacitorCookiesPluginWeb()
      });
      readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64String = reader.result;
          resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(blob);
      });
      normalizeHttpHeaders = (headers = {}) => {
        const originalKeys = Object.keys(headers);
        const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
        const normalized = loweredKeys.reduce((acc, key, index) => {
          acc[key] = headers[originalKeys[index]];
          return acc;
        }, {});
        return normalized;
      };
      buildUrlParams = (params, shouldEncode = true) => {
        if (!params)
          return null;
        const output = Object.entries(params).reduce((accumulator, entry) => {
          const [key, value] = entry;
          let encodedValue;
          let item;
          if (Array.isArray(value)) {
            item = "";
            value.forEach((str) => {
              encodedValue = shouldEncode ? encodeURIComponent(str) : str;
              item += `${key}=${encodedValue}&`;
            });
            item.slice(0, -1);
          } else {
            encodedValue = shouldEncode ? encodeURIComponent(value) : value;
            item = `${key}=${encodedValue}`;
          }
          return `${accumulator}&${item}`;
        }, "");
        return output.substr(1);
      };
      buildRequestInit = (options, extra = {}) => {
        const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
        const headers = normalizeHttpHeaders(options.headers);
        const type = headers["content-type"] || "";
        if (typeof options.data === "string") {
          output.body = options.data;
        } else if (type.includes("application/x-www-form-urlencoded")) {
          const params = new URLSearchParams();
          for (const [key, value] of Object.entries(options.data || {})) {
            params.set(key, value);
          }
          output.body = params.toString();
        } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
          const form = new FormData();
          if (options.data instanceof FormData) {
            options.data.forEach((value, key) => {
              form.append(key, value);
            });
          } else {
            for (const key of Object.keys(options.data)) {
              form.append(key, options.data[key]);
            }
          }
          output.body = form;
          const headers2 = new Headers(output.headers);
          headers2.delete("content-type");
          output.headers = headers2;
        } else if (type.includes("application/json") || typeof options.data === "object") {
          output.body = JSON.stringify(options.data);
        }
        return output;
      };
      CapacitorHttpPluginWeb = class extends WebPlugin {
        /**
         * Perform an Http request given a set of options
         * @param options Options to build the HTTP request
         */
        async request(options) {
          const requestInit = buildRequestInit(options, options.webFetchExtra);
          const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
          const url = urlParams ? `${options.url}?${urlParams}` : options.url;
          const response = await fetch(url, requestInit);
          const contentType = response.headers.get("content-type") || "";
          let { responseType = "text" } = response.ok ? options : {};
          if (contentType.includes("application/json")) {
            responseType = "json";
          }
          let data;
          let blob;
          switch (responseType) {
            case "arraybuffer":
            case "blob":
              blob = await response.blob();
              data = await readBlobAsBase64(blob);
              break;
            case "json":
              data = await response.json();
              break;
            case "document":
            case "text":
            default:
              data = await response.text();
          }
          const headers = {};
          response.headers.forEach((value, key) => {
            headers[key] = value;
          });
          return {
            data,
            headers,
            status: response.status,
            url: response.url
          };
        }
        /**
         * Perform an Http GET request given a set of options
         * @param options Options to build the HTTP request
         */
        async get(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
        }
        /**
         * Perform an Http POST request given a set of options
         * @param options Options to build the HTTP request
         */
        async post(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
        }
        /**
         * Perform an Http PUT request given a set of options
         * @param options Options to build the HTTP request
         */
        async put(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
        }
        /**
         * Perform an Http PATCH request given a set of options
         * @param options Options to build the HTTP request
         */
        async patch(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
        }
        /**
         * Perform an Http DELETE request given a set of options
         * @param options Options to build the HTTP request
         */
        async delete(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
        }
      };
      CapacitorHttp = registerPlugin("CapacitorHttp", {
        web: () => new CapacitorHttpPluginWeb()
      });
    }
  });

  // node_modules/@revenuecat/purchases-typescript-internal-esm/dist/errors.js
  var __extends, PURCHASES_ERROR_CODE, UninitializedPurchasesError, UnsupportedPlatformError;
  var init_errors = __esm({
    "node_modules/@revenuecat/purchases-typescript-internal-esm/dist/errors.js"() {
      __extends = /* @__PURE__ */ (function() {
        var extendStatics = function(d, b) {
          extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
            d2.__proto__ = b2;
          } || function(d2, b2) {
            for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
          };
          return extendStatics(d, b);
        };
        return function(d, b) {
          if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
          extendStatics(d, b);
          function __() {
            this.constructor = d;
          }
          d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
        };
      })();
      (function(PURCHASES_ERROR_CODE2) {
        PURCHASES_ERROR_CODE2["UNKNOWN_ERROR"] = "0";
        PURCHASES_ERROR_CODE2["PURCHASE_CANCELLED_ERROR"] = "1";
        PURCHASES_ERROR_CODE2["STORE_PROBLEM_ERROR"] = "2";
        PURCHASES_ERROR_CODE2["PURCHASE_NOT_ALLOWED_ERROR"] = "3";
        PURCHASES_ERROR_CODE2["PURCHASE_INVALID_ERROR"] = "4";
        PURCHASES_ERROR_CODE2["PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR"] = "5";
        PURCHASES_ERROR_CODE2["PRODUCT_ALREADY_PURCHASED_ERROR"] = "6";
        PURCHASES_ERROR_CODE2["RECEIPT_ALREADY_IN_USE_ERROR"] = "7";
        PURCHASES_ERROR_CODE2["INVALID_RECEIPT_ERROR"] = "8";
        PURCHASES_ERROR_CODE2["MISSING_RECEIPT_FILE_ERROR"] = "9";
        PURCHASES_ERROR_CODE2["NETWORK_ERROR"] = "10";
        PURCHASES_ERROR_CODE2["INVALID_CREDENTIALS_ERROR"] = "11";
        PURCHASES_ERROR_CODE2["UNEXPECTED_BACKEND_RESPONSE_ERROR"] = "12";
        PURCHASES_ERROR_CODE2["RECEIPT_IN_USE_BY_OTHER_SUBSCRIBER_ERROR"] = "13";
        PURCHASES_ERROR_CODE2["INVALID_APP_USER_ID_ERROR"] = "14";
        PURCHASES_ERROR_CODE2["OPERATION_ALREADY_IN_PROGRESS_ERROR"] = "15";
        PURCHASES_ERROR_CODE2["UNKNOWN_BACKEND_ERROR"] = "16";
        PURCHASES_ERROR_CODE2["INVALID_APPLE_SUBSCRIPTION_KEY_ERROR"] = "17";
        PURCHASES_ERROR_CODE2["INELIGIBLE_ERROR"] = "18";
        PURCHASES_ERROR_CODE2["INSUFFICIENT_PERMISSIONS_ERROR"] = "19";
        PURCHASES_ERROR_CODE2["PAYMENT_PENDING_ERROR"] = "20";
        PURCHASES_ERROR_CODE2["INVALID_SUBSCRIBER_ATTRIBUTES_ERROR"] = "21";
        PURCHASES_ERROR_CODE2["LOG_OUT_ANONYMOUS_USER_ERROR"] = "22";
        PURCHASES_ERROR_CODE2["CONFIGURATION_ERROR"] = "23";
        PURCHASES_ERROR_CODE2["UNSUPPORTED_ERROR"] = "24";
        PURCHASES_ERROR_CODE2["EMPTY_SUBSCRIBER_ATTRIBUTES_ERROR"] = "25";
        PURCHASES_ERROR_CODE2["PRODUCT_DISCOUNT_MISSING_IDENTIFIER_ERROR"] = "26";
        PURCHASES_ERROR_CODE2["PRODUCT_DISCOUNT_MISSING_SUBSCRIPTION_GROUP_IDENTIFIER_ERROR"] = "28";
        PURCHASES_ERROR_CODE2["CUSTOMER_INFO_ERROR"] = "29";
        PURCHASES_ERROR_CODE2["SYSTEM_INFO_ERROR"] = "30";
        PURCHASES_ERROR_CODE2["BEGIN_REFUND_REQUEST_ERROR"] = "31";
        PURCHASES_ERROR_CODE2["PRODUCT_REQUEST_TIMED_OUT_ERROR"] = "32";
        PURCHASES_ERROR_CODE2["API_ENDPOINT_BLOCKED"] = "33";
        PURCHASES_ERROR_CODE2["INVALID_PROMOTIONAL_OFFER_ERROR"] = "34";
        PURCHASES_ERROR_CODE2["OFFLINE_CONNECTION_ERROR"] = "35";
      })(PURCHASES_ERROR_CODE || (PURCHASES_ERROR_CODE = {}));
      UninitializedPurchasesError = /** @class */
      (function(_super) {
        __extends(UninitializedPurchasesError2, _super);
        function UninitializedPurchasesError2() {
          var _this = _super.call(this, "There is no singleton instance. Make sure you configure Purchases before trying to get the default instance. More info here: https://errors.rev.cat/configuring-sdk") || this;
          Object.setPrototypeOf(_this, UninitializedPurchasesError2.prototype);
          return _this;
        }
        return UninitializedPurchasesError2;
      })(Error);
      UnsupportedPlatformError = /** @class */
      (function(_super) {
        __extends(UnsupportedPlatformError2, _super);
        function UnsupportedPlatformError2() {
          var _this = _super.call(this, "This method is not available in the current platform.") || this;
          Object.setPrototypeOf(_this, UnsupportedPlatformError2.prototype);
          return _this;
        }
        return UnsupportedPlatformError2;
      })(Error);
    }
  });

  // node_modules/@revenuecat/purchases-typescript-internal-esm/dist/customerInfo.js
  var init_customerInfo = __esm({
    "node_modules/@revenuecat/purchases-typescript-internal-esm/dist/customerInfo.js"() {
    }
  });

  // node_modules/@revenuecat/purchases-typescript-internal-esm/dist/offerings.js
  var PACKAGE_TYPE, INTRO_ELIGIBILITY_STATUS, PRODUCT_CATEGORY, PRODUCT_TYPE, PRORATION_MODE, RECURRENCE_MODE, OFFER_PAYMENT_MODE, PERIOD_UNIT;
  var init_offerings = __esm({
    "node_modules/@revenuecat/purchases-typescript-internal-esm/dist/offerings.js"() {
      (function(PACKAGE_TYPE2) {
        PACKAGE_TYPE2["UNKNOWN"] = "UNKNOWN";
        PACKAGE_TYPE2["CUSTOM"] = "CUSTOM";
        PACKAGE_TYPE2["LIFETIME"] = "LIFETIME";
        PACKAGE_TYPE2["ANNUAL"] = "ANNUAL";
        PACKAGE_TYPE2["SIX_MONTH"] = "SIX_MONTH";
        PACKAGE_TYPE2["THREE_MONTH"] = "THREE_MONTH";
        PACKAGE_TYPE2["TWO_MONTH"] = "TWO_MONTH";
        PACKAGE_TYPE2["MONTHLY"] = "MONTHLY";
        PACKAGE_TYPE2["WEEKLY"] = "WEEKLY";
      })(PACKAGE_TYPE || (PACKAGE_TYPE = {}));
      (function(INTRO_ELIGIBILITY_STATUS2) {
        INTRO_ELIGIBILITY_STATUS2[INTRO_ELIGIBILITY_STATUS2["INTRO_ELIGIBILITY_STATUS_UNKNOWN"] = 0] = "INTRO_ELIGIBILITY_STATUS_UNKNOWN";
        INTRO_ELIGIBILITY_STATUS2[INTRO_ELIGIBILITY_STATUS2["INTRO_ELIGIBILITY_STATUS_INELIGIBLE"] = 1] = "INTRO_ELIGIBILITY_STATUS_INELIGIBLE";
        INTRO_ELIGIBILITY_STATUS2[INTRO_ELIGIBILITY_STATUS2["INTRO_ELIGIBILITY_STATUS_ELIGIBLE"] = 2] = "INTRO_ELIGIBILITY_STATUS_ELIGIBLE";
        INTRO_ELIGIBILITY_STATUS2[INTRO_ELIGIBILITY_STATUS2["INTRO_ELIGIBILITY_STATUS_NO_INTRO_OFFER_EXISTS"] = 3] = "INTRO_ELIGIBILITY_STATUS_NO_INTRO_OFFER_EXISTS";
      })(INTRO_ELIGIBILITY_STATUS || (INTRO_ELIGIBILITY_STATUS = {}));
      (function(PRODUCT_CATEGORY2) {
        PRODUCT_CATEGORY2["NON_SUBSCRIPTION"] = "NON_SUBSCRIPTION";
        PRODUCT_CATEGORY2["SUBSCRIPTION"] = "SUBSCRIPTION";
        PRODUCT_CATEGORY2["UNKNOWN"] = "UNKNOWN";
      })(PRODUCT_CATEGORY || (PRODUCT_CATEGORY = {}));
      (function(PRODUCT_TYPE2) {
        PRODUCT_TYPE2["CONSUMABLE"] = "CONSUMABLE";
        PRODUCT_TYPE2["NON_CONSUMABLE"] = "NON_CONSUMABLE";
        PRODUCT_TYPE2["NON_RENEWABLE_SUBSCRIPTION"] = "NON_RENEWABLE_SUBSCRIPTION";
        PRODUCT_TYPE2["AUTO_RENEWABLE_SUBSCRIPTION"] = "AUTO_RENEWABLE_SUBSCRIPTION";
        PRODUCT_TYPE2["PREPAID_SUBSCRIPTION"] = "PREPAID_SUBSCRIPTION";
        PRODUCT_TYPE2["UNKNOWN"] = "UNKNOWN";
      })(PRODUCT_TYPE || (PRODUCT_TYPE = {}));
      (function(PRORATION_MODE2) {
        PRORATION_MODE2[PRORATION_MODE2["UNKNOWN_SUBSCRIPTION_UPGRADE_DOWNGRADE_POLICY"] = 0] = "UNKNOWN_SUBSCRIPTION_UPGRADE_DOWNGRADE_POLICY";
        PRORATION_MODE2[PRORATION_MODE2["IMMEDIATE_WITH_TIME_PRORATION"] = 1] = "IMMEDIATE_WITH_TIME_PRORATION";
        PRORATION_MODE2[PRORATION_MODE2["IMMEDIATE_AND_CHARGE_PRORATED_PRICE"] = 2] = "IMMEDIATE_AND_CHARGE_PRORATED_PRICE";
        PRORATION_MODE2[PRORATION_MODE2["IMMEDIATE_WITHOUT_PRORATION"] = 3] = "IMMEDIATE_WITHOUT_PRORATION";
        PRORATION_MODE2[PRORATION_MODE2["DEFERRED"] = 6] = "DEFERRED";
        PRORATION_MODE2[PRORATION_MODE2["IMMEDIATE_AND_CHARGE_FULL_PRICE"] = 5] = "IMMEDIATE_AND_CHARGE_FULL_PRICE";
      })(PRORATION_MODE || (PRORATION_MODE = {}));
      (function(RECURRENCE_MODE2) {
        RECURRENCE_MODE2[RECURRENCE_MODE2["INFINITE_RECURRING"] = 1] = "INFINITE_RECURRING";
        RECURRENCE_MODE2[RECURRENCE_MODE2["FINITE_RECURRING"] = 2] = "FINITE_RECURRING";
        RECURRENCE_MODE2[RECURRENCE_MODE2["NON_RECURRING"] = 3] = "NON_RECURRING";
      })(RECURRENCE_MODE || (RECURRENCE_MODE = {}));
      (function(OFFER_PAYMENT_MODE2) {
        OFFER_PAYMENT_MODE2["FREE_TRIAL"] = "FREE_TRIAL";
        OFFER_PAYMENT_MODE2["SINGLE_PAYMENT"] = "SINGLE_PAYMENT";
        OFFER_PAYMENT_MODE2["DISCOUNTED_RECURRING_PAYMENT"] = "DISCOUNTED_RECURRING_PAYMENT";
      })(OFFER_PAYMENT_MODE || (OFFER_PAYMENT_MODE = {}));
      (function(PERIOD_UNIT2) {
        PERIOD_UNIT2["DAY"] = "DAY";
        PERIOD_UNIT2["WEEK"] = "WEEK";
        PERIOD_UNIT2["MONTH"] = "MONTH";
        PERIOD_UNIT2["YEAR"] = "YEAR";
        PERIOD_UNIT2["UNKNOWN"] = "UNKNOWN";
      })(PERIOD_UNIT || (PERIOD_UNIT = {}));
    }
  });

  // node_modules/@revenuecat/purchases-typescript-internal-esm/dist/enums.js
  var PURCHASE_TYPE, BILLING_FEATURE, REFUND_REQUEST_STATUS, LOG_LEVEL, IN_APP_MESSAGE_TYPE, ENTITLEMENT_VERIFICATION_MODE, VERIFICATION_RESULT, PAYWALL_RESULT, STOREKIT_VERSION, PURCHASES_ARE_COMPLETED_BY_TYPE;
  var init_enums = __esm({
    "node_modules/@revenuecat/purchases-typescript-internal-esm/dist/enums.js"() {
      (function(PURCHASE_TYPE2) {
        PURCHASE_TYPE2["INAPP"] = "inapp";
        PURCHASE_TYPE2["SUBS"] = "subs";
      })(PURCHASE_TYPE || (PURCHASE_TYPE = {}));
      (function(BILLING_FEATURE2) {
        BILLING_FEATURE2[BILLING_FEATURE2["SUBSCRIPTIONS"] = 0] = "SUBSCRIPTIONS";
        BILLING_FEATURE2[BILLING_FEATURE2["SUBSCRIPTIONS_UPDATE"] = 1] = "SUBSCRIPTIONS_UPDATE";
        BILLING_FEATURE2[BILLING_FEATURE2["IN_APP_ITEMS_ON_VR"] = 2] = "IN_APP_ITEMS_ON_VR";
        BILLING_FEATURE2[BILLING_FEATURE2["SUBSCRIPTIONS_ON_VR"] = 3] = "SUBSCRIPTIONS_ON_VR";
        BILLING_FEATURE2[BILLING_FEATURE2["PRICE_CHANGE_CONFIRMATION"] = 4] = "PRICE_CHANGE_CONFIRMATION";
      })(BILLING_FEATURE || (BILLING_FEATURE = {}));
      (function(REFUND_REQUEST_STATUS2) {
        REFUND_REQUEST_STATUS2[REFUND_REQUEST_STATUS2["SUCCESS"] = 0] = "SUCCESS";
        REFUND_REQUEST_STATUS2[REFUND_REQUEST_STATUS2["USER_CANCELLED"] = 1] = "USER_CANCELLED";
        REFUND_REQUEST_STATUS2[REFUND_REQUEST_STATUS2["ERROR"] = 2] = "ERROR";
      })(REFUND_REQUEST_STATUS || (REFUND_REQUEST_STATUS = {}));
      (function(LOG_LEVEL2) {
        LOG_LEVEL2["VERBOSE"] = "VERBOSE";
        LOG_LEVEL2["DEBUG"] = "DEBUG";
        LOG_LEVEL2["INFO"] = "INFO";
        LOG_LEVEL2["WARN"] = "WARN";
        LOG_LEVEL2["ERROR"] = "ERROR";
      })(LOG_LEVEL || (LOG_LEVEL = {}));
      (function(IN_APP_MESSAGE_TYPE2) {
        IN_APP_MESSAGE_TYPE2[IN_APP_MESSAGE_TYPE2["BILLING_ISSUE"] = 0] = "BILLING_ISSUE";
        IN_APP_MESSAGE_TYPE2[IN_APP_MESSAGE_TYPE2["PRICE_INCREASE_CONSENT"] = 1] = "PRICE_INCREASE_CONSENT";
        IN_APP_MESSAGE_TYPE2[IN_APP_MESSAGE_TYPE2["GENERIC"] = 2] = "GENERIC";
        IN_APP_MESSAGE_TYPE2[IN_APP_MESSAGE_TYPE2["WIN_BACK_OFFER"] = 3] = "WIN_BACK_OFFER";
      })(IN_APP_MESSAGE_TYPE || (IN_APP_MESSAGE_TYPE = {}));
      (function(ENTITLEMENT_VERIFICATION_MODE2) {
        ENTITLEMENT_VERIFICATION_MODE2["DISABLED"] = "DISABLED";
        ENTITLEMENT_VERIFICATION_MODE2["INFORMATIONAL"] = "INFORMATIONAL";
      })(ENTITLEMENT_VERIFICATION_MODE || (ENTITLEMENT_VERIFICATION_MODE = {}));
      (function(VERIFICATION_RESULT2) {
        VERIFICATION_RESULT2["NOT_REQUESTED"] = "NOT_REQUESTED";
        VERIFICATION_RESULT2["VERIFIED"] = "VERIFIED";
        VERIFICATION_RESULT2["FAILED"] = "FAILED";
        VERIFICATION_RESULT2["VERIFIED_ON_DEVICE"] = "VERIFIED_ON_DEVICE";
      })(VERIFICATION_RESULT || (VERIFICATION_RESULT = {}));
      (function(PAYWALL_RESULT2) {
        PAYWALL_RESULT2["NOT_PRESENTED"] = "NOT_PRESENTED";
        PAYWALL_RESULT2["ERROR"] = "ERROR";
        PAYWALL_RESULT2["CANCELLED"] = "CANCELLED";
        PAYWALL_RESULT2["PURCHASED"] = "PURCHASED";
        PAYWALL_RESULT2["RESTORED"] = "RESTORED";
      })(PAYWALL_RESULT || (PAYWALL_RESULT = {}));
      (function(STOREKIT_VERSION2) {
        STOREKIT_VERSION2["STOREKIT_1"] = "STOREKIT_1";
        STOREKIT_VERSION2["STOREKIT_2"] = "STOREKIT_2";
        STOREKIT_VERSION2["DEFAULT"] = "DEFAULT";
      })(STOREKIT_VERSION || (STOREKIT_VERSION = {}));
      (function(PURCHASES_ARE_COMPLETED_BY_TYPE2) {
        PURCHASES_ARE_COMPLETED_BY_TYPE2["MY_APP"] = "MY_APP";
        PURCHASES_ARE_COMPLETED_BY_TYPE2["REVENUECAT"] = "REVENUECAT";
      })(PURCHASES_ARE_COMPLETED_BY_TYPE || (PURCHASES_ARE_COMPLETED_BY_TYPE = {}));
    }
  });

  // node_modules/@revenuecat/purchases-typescript-internal-esm/dist/purchasesConfiguration.js
  var init_purchasesConfiguration = __esm({
    "node_modules/@revenuecat/purchases-typescript-internal-esm/dist/purchasesConfiguration.js"() {
    }
  });

  // node_modules/@revenuecat/purchases-typescript-internal-esm/dist/callbackTypes.js
  var init_callbackTypes = __esm({
    "node_modules/@revenuecat/purchases-typescript-internal-esm/dist/callbackTypes.js"() {
    }
  });

  // node_modules/@revenuecat/purchases-typescript-internal-esm/dist/webRedemption.js
  var WebPurchaseRedemptionResultType;
  var init_webRedemption = __esm({
    "node_modules/@revenuecat/purchases-typescript-internal-esm/dist/webRedemption.js"() {
      (function(WebPurchaseRedemptionResultType2) {
        WebPurchaseRedemptionResultType2["SUCCESS"] = "SUCCESS";
        WebPurchaseRedemptionResultType2["ERROR"] = "ERROR";
        WebPurchaseRedemptionResultType2["PURCHASE_BELONGS_TO_OTHER_USER"] = "PURCHASE_BELONGS_TO_OTHER_USER";
        WebPurchaseRedemptionResultType2["INVALID_TOKEN"] = "INVALID_TOKEN";
        WebPurchaseRedemptionResultType2["EXPIRED"] = "EXPIRED";
      })(WebPurchaseRedemptionResultType || (WebPurchaseRedemptionResultType = {}));
    }
  });

  // node_modules/@revenuecat/purchases-typescript-internal-esm/dist/index.js
  var init_dist2 = __esm({
    "node_modules/@revenuecat/purchases-typescript-internal-esm/dist/index.js"() {
      init_errors();
      init_customerInfo();
      init_offerings();
      init_enums();
      init_purchasesConfiguration();
      init_callbackTypes();
      init_webRedemption();
    }
  });

  // node_modules/@revenuecat/purchases-capacitor/dist/esm/web.js
  var web_exports = {};
  __export(web_exports, {
    PurchasesWeb: () => PurchasesWeb
  });
  var PurchasesWeb;
  var init_web = __esm({
    "node_modules/@revenuecat/purchases-capacitor/dist/esm/web.js"() {
      init_dist();
      init_dist2();
      PurchasesWeb = class extends WebPlugin {
        constructor() {
          super(...arguments);
          this.shouldMockWebResults = false;
          this.webNotSupportedErrorMessage = "Web not supported in this plugin.";
          this.mockEmptyCustomerInfo = {
            entitlements: {
              all: {},
              active: {},
              verification: VERIFICATION_RESULT.NOT_REQUESTED
            },
            activeSubscriptions: [],
            allPurchasedProductIdentifiers: [],
            latestExpirationDate: null,
            firstSeen: "2023-08-31T15:11:21.445Z",
            originalAppUserId: "mock-web-user-id",
            requestDate: "2023-08-31T15:11:21.445Z",
            allExpirationDates: {},
            allPurchaseDates: {},
            originalApplicationVersion: null,
            originalPurchaseDate: null,
            managementURL: null,
            nonSubscriptionTransactions: [],
            subscriptionsByProductIdentifier: {}
          };
        }
        configure(_configuration) {
          return this.mockNonReturningFunctionIfEnabled("configure");
        }
        setMockWebResults(options) {
          this.shouldMockWebResults = options.shouldMockWebResults;
          return Promise.resolve();
        }
        setSimulatesAskToBuyInSandbox(_simulatesAskToBuyInSandbox) {
          return this.mockNonReturningFunctionIfEnabled("setSimulatesAskToBuyInSandbox");
        }
        addCustomerInfoUpdateListener(_customerInfoUpdateListener) {
          return this.mockReturningFunctionIfEnabled("addCustomerInfoUpdateListener", "mock-callback-id");
        }
        removeCustomerInfoUpdateListener(_options) {
          return this.mockReturningFunctionIfEnabled("removeCustomerInfoUpdateListener", { wasRemoved: false });
        }
        addShouldPurchasePromoProductListener(_shouldPurchasePromoProductListener) {
          return this.mockReturningFunctionIfEnabled("addShouldPurchasePromoProductListener", "mock-callback-id");
        }
        removeShouldPurchasePromoProductListener(_listenerToRemove) {
          return this.mockReturningFunctionIfEnabled("removeShouldPurchasePromoProductListener", { wasRemoved: false });
        }
        getOfferings() {
          const mockOfferings = {
            all: {},
            current: null
          };
          return this.mockReturningFunctionIfEnabled("getOfferings", mockOfferings);
        }
        getCurrentOfferingForPlacement(_options) {
          const mockOffering = null;
          return this.mockReturningFunctionIfEnabled("getCurrentOfferingForPlacement", mockOffering);
        }
        syncAttributesAndOfferingsIfNeeded() {
          const mockOfferings = {
            all: {},
            current: null
          };
          return this.mockReturningFunctionIfEnabled("syncAttributesAndOfferingsIfNeeded", mockOfferings);
        }
        getProducts(_options) {
          const mockProducts = { products: [] };
          return this.mockReturningFunctionIfEnabled("getProducts", mockProducts);
        }
        purchaseStoreProduct(_options) {
          const mockPurchaseResult = {
            productIdentifier: _options.product.identifier,
            customerInfo: this.mockEmptyCustomerInfo,
            transaction: this.mockTransaction(_options.product.identifier)
          };
          return this.mockReturningFunctionIfEnabled("purchaseStoreProduct", mockPurchaseResult);
        }
        purchaseDiscountedProduct(_options) {
          const mockPurchaseResult = {
            productIdentifier: _options.product.identifier,
            customerInfo: this.mockEmptyCustomerInfo,
            transaction: this.mockTransaction(_options.product.identifier)
          };
          return this.mockReturningFunctionIfEnabled("purchaseDiscountedProduct", mockPurchaseResult);
        }
        purchasePackage(_options) {
          const mockPurchaseResult = {
            productIdentifier: _options.aPackage.product.identifier,
            customerInfo: this.mockEmptyCustomerInfo,
            transaction: this.mockTransaction(_options.aPackage.product.identifier)
          };
          return this.mockReturningFunctionIfEnabled("purchasePackage", mockPurchaseResult);
        }
        purchaseSubscriptionOption(_options) {
          const mockPurchaseResult = {
            productIdentifier: _options.subscriptionOption.productId,
            customerInfo: this.mockEmptyCustomerInfo,
            transaction: this.mockTransaction(_options.subscriptionOption.productId)
          };
          return this.mockReturningFunctionIfEnabled("purchaseSubscriptionOption", mockPurchaseResult);
        }
        purchaseDiscountedPackage(_options) {
          const mockPurchaseResult = {
            productIdentifier: _options.aPackage.product.identifier,
            customerInfo: this.mockEmptyCustomerInfo,
            transaction: this.mockTransaction(_options.aPackage.product.identifier)
          };
          return this.mockReturningFunctionIfEnabled("purchaseDiscountedPackage", mockPurchaseResult);
        }
        restorePurchases() {
          const mockResponse = { customerInfo: this.mockEmptyCustomerInfo };
          return this.mockReturningFunctionIfEnabled("restorePurchases", mockResponse);
        }
        recordPurchase(options) {
          const mockResponse = {
            transaction: this.mockTransaction(options.productID)
          };
          return this.mockReturningFunctionIfEnabled("recordPurchase", mockResponse);
        }
        getAppUserID() {
          return this.mockReturningFunctionIfEnabled("getAppUserID", {
            appUserID: "test-web-user-id"
          });
        }
        logIn(_appUserID) {
          const mockLogInResult = {
            customerInfo: this.mockEmptyCustomerInfo,
            created: false
          };
          return this.mockReturningFunctionIfEnabled("logIn", mockLogInResult);
        }
        logOut() {
          const mockResponse = { customerInfo: this.mockEmptyCustomerInfo };
          return this.mockReturningFunctionIfEnabled("logOut", mockResponse);
        }
        setLogLevel(_level) {
          return this.mockNonReturningFunctionIfEnabled("setLogLevel");
        }
        setLogHandler(_logHandler) {
          return this.mockNonReturningFunctionIfEnabled("setLogHandler");
        }
        getCustomerInfo() {
          const mockResponse = { customerInfo: this.mockEmptyCustomerInfo };
          return this.mockReturningFunctionIfEnabled("getCustomerInfo", mockResponse);
        }
        syncPurchases() {
          return this.mockNonReturningFunctionIfEnabled("syncPurchases");
        }
        syncObserverModeAmazonPurchase(_options) {
          return this.mockNonReturningFunctionIfEnabled("syncObserverModeAmazonPurchase");
        }
        syncAmazonPurchase(_options) {
          return this.mockNonReturningFunctionIfEnabled("syncAmazonPurchase");
        }
        enableAdServicesAttributionTokenCollection() {
          return this.mockNonReturningFunctionIfEnabled("enableAdServicesAttributionTokenCollection");
        }
        isAnonymous() {
          const mockResponse = { isAnonymous: false };
          return this.mockReturningFunctionIfEnabled("isAnonymous", mockResponse);
        }
        checkTrialOrIntroductoryPriceEligibility(_productIdentifiers) {
          return this.mockReturningFunctionIfEnabled("checkTrialOrIntroductoryPriceEligibility", {});
        }
        getPromotionalOffer(_options) {
          return this.mockReturningFunctionIfEnabled("getPromotionalOffer", void 0);
        }
        getEligibleWinBackOffersForProduct(_options) {
          return this.mockReturningFunctionIfEnabled("getEligibleWinBackOffersForProduct", { eligibleWinBackOffers: [] });
        }
        getEligibleWinBackOffersForPackage(_options) {
          return this.mockReturningFunctionIfEnabled("getEligibleWinBackOffersForPackage", { eligibleWinBackOffers: [] });
        }
        purchaseProductWithWinBackOffer(_options) {
          return this.mockReturningFunctionIfEnabled("purchaseProductWithWinBackOffer", void 0);
        }
        purchasePackageWithWinBackOffer(_options) {
          return this.mockReturningFunctionIfEnabled("purchasePackageWithWinBackOffer", void 0);
        }
        invalidateCustomerInfoCache() {
          return this.mockNonReturningFunctionIfEnabled("invalidateCustomerInfoCache");
        }
        presentCodeRedemptionSheet() {
          return this.mockNonReturningFunctionIfEnabled("presentCodeRedemptionSheet");
        }
        setAttributes(_attributes) {
          return this.mockNonReturningFunctionIfEnabled("setAttributes");
        }
        setEmail(_email) {
          return this.mockNonReturningFunctionIfEnabled("setEmail");
        }
        setPhoneNumber(_phoneNumber) {
          return this.mockNonReturningFunctionIfEnabled("setPhoneNumber");
        }
        setDisplayName(_displayName) {
          return this.mockNonReturningFunctionIfEnabled("setDisplayName");
        }
        setPushToken(_pushToken) {
          return this.mockNonReturningFunctionIfEnabled("setPushToken");
        }
        setProxyURL(_url) {
          return this.mockNonReturningFunctionIfEnabled("setProxyURL");
        }
        collectDeviceIdentifiers() {
          return this.mockNonReturningFunctionIfEnabled("collectDeviceIdentifiers");
        }
        setAdjustID(_adjustID) {
          return this.mockNonReturningFunctionIfEnabled("setAdjustID");
        }
        setAppsflyerID(_appsflyerID) {
          return this.mockNonReturningFunctionIfEnabled("setAppsflyerID");
        }
        setFBAnonymousID(_fbAnonymousID) {
          return this.mockNonReturningFunctionIfEnabled("setFBAnonymousID");
        }
        setMparticleID(_mparticleID) {
          return this.mockNonReturningFunctionIfEnabled("setMparticleID");
        }
        setCleverTapID(_cleverTapID) {
          return this.mockNonReturningFunctionIfEnabled("setCleverTapID");
        }
        setMixpanelDistinctID(_mixpanelDistinctID) {
          return this.mockNonReturningFunctionIfEnabled("setMixpanelDistinctID");
        }
        setFirebaseAppInstanceID(_firebaseAppInstanceID) {
          return this.mockNonReturningFunctionIfEnabled("setFirebaseAppInstanceID");
        }
        setOnesignalID(_onesignalID) {
          return this.mockNonReturningFunctionIfEnabled("setOnesignalID");
        }
        setOnesignalUserID(_onesignalUserID) {
          return this.mockNonReturningFunctionIfEnabled("setOnesignalUserID");
        }
        setAirshipChannelID(_airshipChannelID) {
          return this.mockNonReturningFunctionIfEnabled("setAirshipChannelID");
        }
        setMediaSource(_mediaSource) {
          return this.mockNonReturningFunctionIfEnabled("setMediaSource");
        }
        setCampaign(_campaign) {
          return this.mockNonReturningFunctionIfEnabled("setCampaign");
        }
        setAdGroup(_adGroup) {
          return this.mockNonReturningFunctionIfEnabled("setAdGroup");
        }
        setAd(_ad) {
          return this.mockNonReturningFunctionIfEnabled("setAd");
        }
        setKeyword(_keyword) {
          return this.mockNonReturningFunctionIfEnabled("setKeyword");
        }
        setCreative(_creative) {
          return this.mockNonReturningFunctionIfEnabled("setCreative");
        }
        canMakePayments(_features) {
          return this.mockReturningFunctionIfEnabled("canMakePayments", {
            canMakePayments: true
          });
        }
        beginRefundRequestForActiveEntitlement() {
          const mockResult = {
            refundRequestStatus: REFUND_REQUEST_STATUS.USER_CANCELLED
          };
          return this.mockReturningFunctionIfEnabled("beginRefundRequestForActiveEntitlement", mockResult);
        }
        beginRefundRequestForEntitlement(_entitlementInfo) {
          const mockResult = {
            refundRequestStatus: REFUND_REQUEST_STATUS.USER_CANCELLED
          };
          return this.mockReturningFunctionIfEnabled("beginRefundRequestForEntitlement", mockResult);
        }
        beginRefundRequestForProduct(_storeProduct) {
          const mockResult = {
            refundRequestStatus: REFUND_REQUEST_STATUS.USER_CANCELLED
          };
          return this.mockReturningFunctionIfEnabled("beginRefundRequestForProduct", mockResult);
        }
        showInAppMessages(_options) {
          return this.mockNonReturningFunctionIfEnabled("showInAppMessages");
        }
        isConfigured() {
          const mockResult = { isConfigured: true };
          return this.mockReturningFunctionIfEnabled("isConfigured", mockResult);
        }
        mockTransaction(productIdentifier) {
          return {
            productIdentifier,
            purchaseDate: (/* @__PURE__ */ new Date()).toISOString(),
            transactionIdentifier: ""
          };
        }
        mockNonReturningFunctionIfEnabled(functionName) {
          if (!this.shouldMockWebResults) {
            return Promise.reject(this.webNotSupportedErrorMessage);
          }
          console.log(`${functionName} called on web with mocking enabled. No-op`);
          return Promise.resolve();
        }
        mockReturningFunctionIfEnabled(functionName, returnValue) {
          if (!this.shouldMockWebResults) {
            return Promise.reject(this.webNotSupportedErrorMessage);
          }
          console.log(`${functionName} called on web with mocking enabled. Returning mocked value`);
          return Promise.resolve(returnValue);
        }
      };
    }
  });

  // node_modules/@revenuecat/purchases-capacitor/dist/esm/index.js
  init_dist();

  // node_modules/@revenuecat/purchases-capacitor/dist/esm/definitions.js
  init_dist2();

  // node_modules/@revenuecat/purchases-capacitor/dist/esm/index.js
  var Purchases = registerPlugin("Purchases", {
    web: () => Promise.resolve().then(() => (init_web(), web_exports)).then((m) => new m.PurchasesWeb())
  });

  // native/purchases-adapter.js
  function createNativePurchases({ pendingPrefix, getUser, platform: platform2, publicApiKey, products, api: api2, onConfirmed, beforePurchase }) {
    let configured = false, identity = null, inFlight = false, queue = Promise.resolve();
    if (!["ios", "android"].includes(platform2)) throw Error("native platform required");
    const store = platform2 === "ios" ? "APP_STORE" : "PLAY_STORE";
    if (!["mjabid-ios-production-pending-", "mjabid-ios-sandbox-pending-", "mjabid-ios-flight-pending-"].includes(pendingPrefix)) throw Error("\u0645\u062A\u062C\u0631 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D");
    const flight = pendingPrefix === "mjabid-ios-flight-pending-";
    const customers = /* @__PURE__ */ new Map(), owners = /* @__PURE__ */ new Map();
    const user2 = () => {
      const u = getUser();
      if (!u?.uid || u.isAnonymous) throw Error("\u0633\u062C\u0651\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u062D\u0633\u0627\u0628 \u0645\u062D\u0641\u0648\u0638 \u0642\u0628\u0644 \u0627\u0644\u0634\u0631\u0627\u0621");
      return u;
    };
    const guard = (uid) => {
      const u = getUser();
      if (u?.uid !== uid || u.isAnonymous) throw Error("\u062A\u063A\u064A\u0631 \u0627\u0644\u062D\u0633\u0627\u0628\u061B \u062A\u064F\u0633\u062C\u0644 \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0644\u0644\u062D\u0633\u0627\u0628 \u0627\u0644\u0630\u064A \u0628\u062F\u0623 \u0627\u0644\u0634\u0631\u0627\u0621");
    };
    function serial(fn) {
      const next = queue.then(fn, fn);
      queue = next.catch(() => {
      });
      return next;
    }
    async function identify(uid) {
      guard(uid);
      if (configured && identity === uid) return;
      let appUserID = uid;
      if (flight) {
        const result = await api2("/identity", {});
        guard(uid);
        const id = result?.customer;
        if (result?.ok !== true || result.environment !== "FLIGHT" || typeof id !== "string" || !/^tf345_[0-9a-f]{64}$/.test(id) || id === uid || customers.has(uid) && customers.get(uid) !== id || owners.has(id) && owners.get(id) !== uid)
          throw Error("\u062A\u0639\u0630\u0651\u0631 \u062A\u0623\u0643\u064A\u062F \u0647\u0648\u064A\u0629 \u0627\u0644\u0645\u062A\u062C\u0631. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.");
        customers.set(uid, id);
        owners.set(id, uid);
        appUserID = id;
      }
      if (!configured) {
        if (typeof publicApiKey !== "string" || !(platform2 === "ios" ? publicApiKey.startsWith("appl_") : publicApiKey.startsWith("goog_"))) throw Error("\u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A \u0644\u0645 \u062A\u064F\u062C\u0647\u0632 \u0628\u0639\u062F");
        await Purchases.configure({ apiKey: publicApiKey, appUserID });
        configured = true;
        identity = uid;
      } else {
        if (flight) identity = null;
        await Purchases.logIn({ appUserID });
        identity = uid;
      }
      guard(uid);
    }
    async function list(kind) {
      const uid = user2().uid;
      return serial(async () => {
        await identify(uid);
        guard(uid);
        const ids = Object.entries(products).filter(([, p]) => p.kind === kind).map(([id]) => id);
        const result = await Purchases.getProducts({ productIdentifiers: ids, type: kind === "gold" ? "NON_SUBSCRIPTION" : "SUBSCRIPTION" });
        guard(uid);
        return result.products.filter((p) => ids.includes(p.identifier));
      });
    }
    const pendingKey = (uid) => pendingPrefix + uid;
    function pending(uid) {
      try {
        return JSON.parse(localStorage.getItem(pendingKey(uid)) || "[]");
      } catch (_) {
        return [];
      }
    }
    function remember(uid, transactionId) {
      const all = pending(uid);
      if (!all.includes(transactionId)) {
        all.push(transactionId);
        localStorage.setItem(pendingKey(uid), JSON.stringify(all));
      }
    }
    async function verify(uid, transactionId, expectedProduct) {
      guard(uid);
      const result = await api2("/purchase-status", { store, transactionId });
      guard(uid);
      const testReceipt = result.status === "test_confirmed";
      if (testReceipt && (!flight || result.environment !== "FLIGHT" || result.kind !== "gold" || result.gold !== 0 || typeof result.productId !== "string" || !Object.prototype.hasOwnProperty.call(products, result.productId) || products[result.productId].kind !== "gold" || expectedProduct && result.productId !== expectedProduct)) throw Error("\u062A\u0639\u0630\u0651\u0631 \u0645\u0637\u0627\u0628\u0642\u0629 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 \u0645\u0639 \u0627\u0644\u0637\u0644\u0628.");
      if (testReceipt || ["completed", "subscription_recorded", "refund_review", "subscription_cancelled"].includes(result.status)) {
        localStorage.setItem(pendingKey(uid), JSON.stringify(pending(uid).filter((id) => id !== transactionId)));
        if (["completed", "subscription_recorded"].includes(result.status)) {
          try {
            await onConfirmed?.(result);
          } catch (_) {
          }
          guard(uid);
        }
      }
      return { ...result, transactionId };
    }
    async function purchase(product, onTransaction) {
      if (inFlight) throw Error("\u062A\u0648\u062C\u062F \u0639\u0645\u0644\u064A\u0629 \u0634\u0631\u0627\u0621 \u0642\u064A\u062F \u0627\u0644\u062A\u0646\u0641\u064A\u0630");
      const uid = user2().uid;
      if (!Object.prototype.hasOwnProperty.call(products, product?.identifier || "")) throw Error("\u0628\u0627\u0642\u0629 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629");
      inFlight = true;
      try {
        return await serial(async () => {
          await identify(uid);
          guard(uid);
          await beforePurchase?.();
          guard(uid);
          const kind = products[product.identifier].kind;
          const result = await Purchases.getProducts({ productIdentifiers: [product.identifier], type: kind === "gold" ? "NON_SUBSCRIPTION" : "SUBSCRIPTION" });
          const found = result.products.find((p) => p.identifier === product.identifier);
          guard(uid);
          if (!found) throw Error("\u0627\u0644\u0628\u0627\u0642\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0641\u064A \u0645\u062A\u062C\u0631 \u062C\u0647\u0627\u0632\u0643");
          if (found.priceString !== product.priceString) throw Error("\u062A\u063A\u064A\u0631 \u0627\u0644\u0633\u0639\u0631\u061B \u0623\u0639\u062F \u0641\u062A\u062D \u0627\u0644\u0628\u0627\u0642\u0629 \u0644\u0645\u0631\u0627\u062C\u0639\u062A\u0647");
          let paid;
          try {
            paid = await Purchases.purchaseStoreProduct({ product: found });
          } catch (error) {
            if (error?.userCancelled === true || String(error?.code) === "1") return { status: "cancelled" };
            if (String(error?.code) === "20") return { status: "awaiting_confirmation" };
            throw Error("\u062A\u0639\u0630\u0651\u0631 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0644\u062F\u0649 Apple. \u0631\u0627\u062C\u0639 \u062D\u0627\u0644\u0629 \u0627\u0644\u0634\u0631\u0627\u0621 \u0642\u0628\u0644 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.");
          }
          const transactionId = paid.transaction?.transactionIdentifier;
          if (typeof transactionId !== "string" || !transactionId) return { status: "awaiting_confirmation" };
          onTransaction?.(transactionId);
          remember(uid, transactionId);
          guard(uid);
          return await verify(uid, transactionId, found.identifier);
        });
      } catch (e) {
        if (e?.userCancelled === true || String(e?.code) === "1") return { status: "cancelled" };
        throw e;
      } finally {
        inFlight = false;
      }
    }
    async function resume2(onlyTransaction, expectedProduct) {
      const uid = user2().uid;
      return serial(async () => {
        await identify(uid);
        guard(uid);
        const results = [];
        for (const id of onlyTransaction ? [onlyTransaction] : pending(uid)) results.push(await verify(uid, id, expectedProduct));
        return results;
      });
    }
    async function restore2() {
      if (inFlight) throw Error("\u0627\u0646\u062A\u0638\u0631 \u0627\u0643\u062A\u0645\u0627\u0644 \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u0634\u0631\u0627\u0621");
      const uid = user2().uid;
      return serial(async () => {
        await identify(uid);
        guard(uid);
        await Purchases.restorePurchases();
        guard(uid);
        return api2("/vip-status", {});
      });
    }
    return { list, purchase, resume: resume2, restore: restore2, isBusy: () => inFlight };
  }

  // native/shop-entry.js
  var KEYS = { ios: "appl_DaFDRgTQyjQCUPyelvtRtyklBBC", android: "" };
  var PRODUCTS = {
    "mjabid.gold.1500": {
      "kind": "gold",
      "tierKey": "tier1",
      "baseGold": 1500
    },
    "mjabid.gold.3300": {
      "kind": "gold",
      "tierKey": "tier2",
      "baseGold": 3300
    },
    "mjabid.gold.7500": {
      "kind": "gold",
      "tierKey": "tier3",
      "baseGold": 7500
    },
    "mjabid.gold.21000": {
      "kind": "gold",
      "tierKey": "tier4",
      "baseGold": 21e3
    },
    "mjabid.gold.45000": {
      "kind": "gold",
      "tierKey": "tier5",
      "baseGold": 45e3
    },
    "com.mjabid.play.plus.monthly": {
      "kind": "vip",
      "plan": "monthly",
      "title": "\u0634\u0647\u0631 \u0648\u0627\u062D\u062F",
      "period": "\u0634\u0647\u0631"
    },
    "com.mjabid.play.plus.quarterly": {
      "kind": "vip",
      "plan": "quarterly",
      "title": "\u062B\u0644\u0627\u062B\u0629 \u0623\u0634\u0647\u0631",
      "period": "3 \u0623\u0634\u0647\u0631"
    },
    "com.mjabid.play.plus.yearly": {
      "kind": "vip",
      "plan": "yearly",
      "title": "\u0633\u0646\u0629 \u0643\u0627\u0645\u0644\u0629",
      "period": "\u0633\u0646\u0629"
    }
  };
  var routes = {
    PRODUCTION: {
      host: "waggif-baloot.samisalimhdmaol.workers.dev",
      project: "jops-e508d",
      pending: "mjabid-ios-production-pending-",
      ttl: 45e3,
      paths: {
        "/readiness": "/ios-store/v1/readiness",
        "/commerce": "/ios-store/v1/commerce",
        "/purchase-status": "/ios-store/v1/purchase-status",
        "/vip-status": "/ios-store/v1/vip-status"
      }
    },
    FLIGHT: {
      host: "waggif-baloot.samisalimhdmaol.workers.dev",
      project: "jops-e508d",
      pending: "mjabid-ios-flight-pending-",
      ttl: 3e3,
      paths: {
        "/readiness": "/ios-store/v1/flight/readiness",
        "/commerce": "/ios-store/v1/flight/commerce",
        "/purchase-status": "/ios-store/v1/flight/purchase-status",
        "/vip-status": "/ios-store/v1/flight/vip-status",
        "/identity": "/ios-store/v1/flight/identity"
      }
    },
    SANDBOX: {
      host: "majabeed-sandbox.samisalimhdmaol.workers.dev",
      project: "majabeed-sandbox",
      pending: "mjabid-ios-sandbox-pending-",
      ttl: 3e3,
      paths: {
        "/readiness": "/native/readiness",
        "/commerce": "/commerce",
        "/purchase-status": "/native/purchase-status",
        "/vip-status": "/vip-status"
      }
    }
  };
  var platform = () => window.Capacitor?.getPlatform?.();
  var bound = null;
  function route() {
    const name = window.MajabeedStoreEnvironment;
    if (name !== "PRODUCTION" && name !== "SANDBOX" && name !== "FLIGHT") return null;
    if (name === "FLIGHT" && (window.__mjStoreKit !== "SANDBOX" || window.location.protocol !== "capacitor:" || window.location.hostname !== "localhost" || window.location.port)) return null;
    if (name === "PRODUCTION" && window.__mjStoreKit === "SANDBOX") return null;
    const selected = routes[name];
    if (bound && bound !== selected || platform() !== "ios" || typeof GAME_SRV === "undefined" || GAME_SRV !== selected.host || typeof FB === "undefined" || FB?.auth?.app?.options?.projectId !== selected.project) return null;
    bound = selected;
    return selected;
  }
  var native = () => !!route();
  var user = () => native() && FB.user?.uid && FB.auth?.currentUser?.uid === FB.user.uid ? FB.user : null;
  var accountMatches = (uid) => {
    const u = user();
    return !!uid && u?.uid === uid && !u.isAnonymous;
  };
  var statusTtl = () => route()?.ttl || 0;
  var number = (n) => Number(n).toLocaleString("en-US");
  var displayPrice = (p) => p.priceString.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (c) => String(c.charCodeAt(0) & 15)).replace(/\u066b/g, ".").replace(/\u066c/g, ",");
  var adapter = null;
  var dialog = null;
  var epoch = 0;
  var renderEpoch = 0;
  var previousFocus = null;
  async function api(path, body) {
    const service = route(), endpoint = service?.paths[path];
    if (!endpoint) throw Error("\u0645\u062A\u062C\u0631 Apple \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632");
    const versioned = service !== routes.SANDBOX && (path === "/readiness" || path === "/commerce");
    const query = versioned && typeof APP_VERSION === "string" ? "?appVersion=" + encodeURIComponent(APP_VERSION) : "";
    const u = user();
    if (body) {
      if (!accountMatches(u?.uid)) throw Error("\u0633\u062C\u0651\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u062D\u0633\u0627\u0628 \u0645\u062D\u0641\u0648\u0638 \u0623\u0648\u0644\u064B\u0627");
      const enabled = await availability();
      if (service === routes.SANDBOX && !enabled && path === "/purchase-status" || route() !== service || !accountMatches(u.uid)) throw Error("\u0627\u0644\u0645\u062A\u062C\u0631 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u062D\u0627\u0644\u064A\u064B\u0627.");
    }
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15e3);
    try {
      const headers = { "content-type": "application/json" };
      if (body) {
        const cancelled = new Promise((_, reject) => controller.signal.addEventListener(
          "abort",
          () => reject(Error("\u062A\u0639\u0630\u0651\u0631 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0627\u062A\u0635\u0627\u0644\u061B \u0623\u0639\u062F \u0627\u0644\u062A\u062D\u0642\u0642")),
          { once: true }
        ));
        headers.authorization = "Bearer " + await Promise.race([u.getIdToken(), cancelled]);
      }
      const check = () => {
        if (controller.signal.aborted || route() !== service || body && !accountMatches(u.uid)) throw Error("\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062D\u0633\u0627\u0628 \u0648\u0627\u0644\u0645\u062A\u062C\u0631.");
      };
      check();
      const r = await fetch("https://" + service.host + endpoint + query, {
        method: body ? "POST" : "GET",
        headers,
        redirect: "error",
        cache: "no-store",
        body: body ? JSON.stringify(body) : void 0,
        signal: controller.signal
      });
      const d = await r.json();
      check();
      if (!r.ok || r.redirected || d?.ok !== true || (service === routes.FLIGHT || d.environment != null) && d.environment !== window.MajabeedStoreEnvironment || d.sandbox != null && d.sandbox !== (service !== routes.PRODUCTION)) throw Error("\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062E\u062F\u0645\u0629 \u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A. \u062D\u0627\u0648\u0644 \u0644\u0627\u062D\u0642\u064B\u0627.");
      if (path === "/commerce") validateAppleTiers(d);
      if (path === "/vip-status") validateMembership(d, !!body.uid && body.uid !== u.uid, service);
      return d;
    } finally {
      clearTimeout(timer);
    }
  }
  function validateMembership(d, other, service) {
    const fail = () => {
      throw Error("\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0639\u0636\u0648\u064A\u0629. \u062D\u0627\u0648\u0644 \u0645\u0646 \u062C\u062F\u064A\u062F.");
    };
    if (typeof d.active !== "boolean" || !Number.isSafeInteger(d.serverTime) || d.serverTime <= 0) fail();
    if (other) return;
    const production = service !== routes.SANDBOX;
    if (d.ready !== true || (production ? typeof d.iosStoreV1 !== "boolean" : d.iosStoreV1 !== void 0)) fail();
    if (!d.active) return;
    const end = d.accessUntil ?? d.expiresAt;
    if (!Number.isSafeInteger(d.expiresAt) || d.expiresAt <= 0 || !Number.isSafeInteger(end) || end <= d.serverTime || d.gracePeriod !== true && end > d.expiresAt) fail();
    if ((!production || d.iosStoreV1) && (d.store !== "app_store" || !applePlan(d.plan))) fail();
  }
  var applePlan = (plan) => Object.values(PRODUCTS).some((p) => p.kind === "vip" && p.plan === plan);
  async function readMembership(uid, target) {
    if (!accountMatches(uid)) throw Error("\u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u062D\u0633\u0627\u0628.");
    return api("/vip-status", target && target !== uid ? { uid: target } : {});
  }
  function validateAppleTiers(d) {
    const expected = Object.values(PRODUCTS).filter((x) => x.kind === "gold");
    if (!Array.isArray(d.packages) || d.packages.length !== expected.length || expected.some((x) => !d.packages.some((p) => p.key === x.tierKey && p.baseGold === x.baseGold && p.gold === x.baseGold))) throw Error("\u0628\u0627\u0642\u0627\u062A \u0627\u0644\u0630\u0647\u0628 \u063A\u064A\u0631 \u0645\u062A\u0637\u0627\u0628\u0642\u0629. \u0627\u0644\u0634\u0631\u0627\u0621 \u0645\u062A\u0648\u0642\u0641.");
  }
  async function readiness() {
    if (!native() || !KEYS[platform()]) throw Error("\u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632 \u0628\u0639\u062F.");
    const d = await api("/readiness");
    if (!native() || d.environment !== window.MajabeedStoreEnvironment || typeof d.enabled !== "boolean" || d.stores?.ios !== d.enabled || d.stores?.android !== false) throw Error("\u0627\u0644\u0645\u062A\u062C\u0631 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u062D\u0627\u0644\u064A\u064B\u0627.");
    const canRestore = route() !== routes.SANDBOX ? d.canRestore === true : d.enabled;
    return { enabled: d.enabled && canRestore, canRestore };
  }
  async function availability() {
    return (await readiness()).enabled;
  }
  async function ready() {
    if (!await availability()) throw Error("\u0627\u0644\u0645\u062A\u062C\u0631 \u0642\u064A\u062F \u0627\u0644\u062A\u062C\u0647\u064A\u0632. \u062D\u0627\u0648\u0644 \u0644\u0627\u062D\u0642\u064B\u0627.");
  }
  function client() {
    if (!native()) throw Error("\u0645\u062A\u062C\u0631 Apple \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632");
    if (adapter) return adapter;
    adapter = createNativePurchases({
      pendingPrefix: route().pending,
      getUser: user,
      platform: platform(),
      publicApiKey: KEYS[platform()],
      products: PRODUCTS,
      api,
      beforePurchase: async () => {
        await ready();
        await api("/commerce");
      },
      onConfirmed: async (r) => {
        if (r.kind === "gold") {
          await freshGold();
          refreshHome();
        }
        if (r.kind === "vip") await window.VipClient?.refresh(true);
      }
    });
    return adapter;
  }
  function close() {
    epoch++;
    const previous = previousFocus;
    previousFocus = null;
    dialog?.remove();
    dialog = null;
    previous?.focus?.({ preventScroll: true });
  }
  function shell() {
    close();
    previousFocus = document.activeElement;
    dialog = document.createElement("div");
    dialog.className = "gcOverlay";
    dialog.id = "nativePurchaseDialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "nativePurchaseTitle");
    dialog.innerHTML = '<section class="gcDialog"><button class="gcClose" type="button" aria-label="\u0625\u063A\u0644\u0627\u0642">\xD7</button><div class="gcMedallion" aria-hidden="true"></div><small class="gcEyebrow">\u0645\u062A\u062C\u0631 \u0645\u062C\u0627\u0628\u064A\u062F</small><h2 id="nativePurchaseTitle" tabindex="-1"></h2><p class="nativeStatus" role="status" aria-live="polite"></p><div class="nativeDetails"></div><div class="nativeActions"></div><small class="nativeFootnote"></small></section>';
    dialog.querySelector(".gcEyebrow").textContent = "\u0645\u062A\u062C\u0631 \u0645\u062C\u0627\u0628\u064A\u062F";
    document.body.append(dialog);
    dialog.querySelector(".gcClose").onclick = close;
    dialog.onkeydown = (e) => {
      if (e.key === "Escape") {
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const items = [...dialog.querySelectorAll("button:not(:disabled),a[href]")], i = items.indexOf(document.activeElement);
      if (i < 0 || e.shiftKey && i === 0 || !e.shiftKey && i === items.length - 1) {
        e.preventDefault();
        items[e.shiftKey ? items.length - 1 : 0].focus();
      }
    };
    return { generation: epoch, uid: user()?.uid };
  }
  var live = (c) => dialog && epoch === c.generation && user()?.uid === c.uid;
  var crest = {
    plus: '<path d="m6 14 11 7 7-14 7 14 11-7-5 21H11Z" fill="currentColor"/><path d="M12 40h24" stroke-width="3"/><path d="m24 20 4 5-4 5-4-5Z" fill="#ffec99" stroke="none"/>',
    wait: '<circle cx="24" cy="24" r="15" opacity=".22"/><path d="M24 9a15 15 0 0 1 15 15" stroke-width="5"/>',
    ok: '<path d="m10 24 9 10 20-21" stroke-width="5"/>',
    info: '<circle cx="24" cy="24" r="17"/><path d="M24 21v12m0-19v1" stroke-width="4"/>',
    gold: '<ellipse cx="24" cy="24" rx="15" ry="17"/><path d="m24 14 6 10-6 10-6-10Z" fill="currentColor"/>'
  };
  function state(title, message, mode = "info", art = 0) {
    if (!dialog) return;
    const q = (s) => dialog.querySelector(s), icon = q(".gcMedallion"), done = mode === "received" || mode === "activated";
    dialog.dataset.mode = mode;
    q(".nativeLegal")?.remove();
    const gold = mode === "gold" || mode === "received";
    const mark = gold ? "gold" : mode === "activated" ? "ok" : mode === "plans" ? "plus" : mode;
    icon.innerHTML = gold && typeof window.uiGoldArt === "function" ? window.uiGoldArt(art) : '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5">' + (crest[mark] || crest.info) + "</svg>";
    icon.classList.toggle("gcLoading", mode === "wait");
    if (done) for (let i = 0; i < 12; i++) {
      const fleck = document.createElement("i");
      fleck.style.setProperty("--angle", String(i * 30) + "deg");
      fleck.style.setProperty("--reach", (i % 2 ? 52 : 65) + "px");
      icon.append(fleck);
    }
    q("h2").textContent = title;
    q(".nativeStatus").textContent = message;
    q(".nativeDetails").replaceChildren();
    q(".nativeActions").replaceChildren();
    q(".nativeFootnote").textContent = "";
    q("h2").focus({ preventScroll: true });
    q(".gcDialog").scrollTop = 0;
  }
  function action(label, fn, secondary = false) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = secondary ? "gcSecondary" : "gcPrimary";
    b.textContent = label;
    b.onclick = () => {
      if (b.isConnected && !b.disabled) return fn();
    };
    dialog.querySelector(".nativeActions").append(b);
    return b;
  }
  function detail(label, value) {
    const row = document.createElement("div");
    row.className = "gcDetail";
    const a = document.createElement("span"), b = document.createElement("strong");
    a.textContent = label;
    b.textContent = value;
    row.append(a, b);
    dialog.querySelector(".nativeDetails").append(row);
  }
  function foot(text) {
    dialog.querySelector(".nativeFootnote").textContent = text;
  }
  function unavailable(e) {
    state("\u062A\u0639\u0630\u0651\u0631 \u0641\u062A\u062D \u0627\u0644\u0645\u062A\u062C\u0631", e?.message || "\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u062A\u0635\u0627\u0644\u0643 \u0648\u062D\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649.");
    action("\u0625\u063A\u0644\u0627\u0642", close, true);
  }
  function benefits() {
    const list = document.createElement("ul");
    list.className = "mjPerks";
    list.setAttribute("aria-label", "\u0645\u0632\u0627\u064A\u0627 \u0628\u0644\u0633");
    list.innerHTML = '<li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5M12 15v5m-4 0h8"/></svg><span><b>3 \u062A\u0630\u0627\u0643\u0631 \u064A\u0648\u0645\u064A\u064B\u0627</b>\u0644\u062F\u062E\u0648\u0644 \u0627\u0644\u0643\u0623\u0633</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 5v2m0 4v2m0 4v2M9 10v4m-2-2h4"/></svg><span><b>3 \u062A\u0630\u0627\u0643\u0631 \u064A\u0648\u0645\u064A\u064B\u0627</b>\u0644\u0625\u0646\u0634\u0627\u0621 \u062C\u0644\u0633\u0627\u062A \u0648\u062F\u064A\u0629</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 3Q11 11 18 12Q11 13 10 21Q9 13 2 12Q9 11 10 3zM19 3v5m-2.5-2.5h5M18 16v4m-2-2h4"/></svg><span>\u062A\u0641\u0627\u0639\u0644\u0627\u062A \u0645\u062C\u0627\u0646\u064A\u0629</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 17H3V5h13m3 0h2v12H10m-2 4h8M3 21 21 3M10 8v4l4-2z"/></svg><span>\u062F\u0648\u0646 \u0625\u0639\u0644\u0627\u0646\u0627\u062A \u0628\u064A\u0646\u064A\u0629</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16v4H4zM5 11v10h14V11M12 7v14M12 7C4 7 5 2 8 2q3 0 4 5M12 7c8 0 7-5 4-5q-3 0-4 5"/></svg><span>\u062C\u0648\u0627\u0626\u0632 \u0627\u0644\u062F\u062E\u0648\u0644 \u0627\u0644\u064A\u0648\u0645\u064A\u0629</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M8 4a2 2 0 1 0 .01 0M16 10a2 2 0 1 0 .01 0M10 16a2 2 0 1 0 .01 0"/></svg><span>\u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062C\u0644\u0633\u0629 \u0627\u0644\u062E\u0627\u0635\u0629</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6l5 4 4-6 4 6 5-4-2 10H5zM6 20h12"/></svg><span>\u0634\u0627\u0631\u0629 \u0628\u0644\u0633 \u0639\u0644\u0649 \u0635\u0648\u0631\u062A\u0643 \u0627\u0644\u0634\u062E\u0635\u064A\u0629</span></li>';
    dialog.querySelector(".nativeDetails").append(list);
  }
  function legal() {
    const row = document.createElement("p");
    row.className = "nativeLegal";
    for (const [title, href] of [["\u0633\u064A\u0627\u0633\u0629 \u0627\u0644\u062E\u0635\u0648\u0635\u064A\u0629", "privacy.html"], ["\u0634\u0631\u0648\u0637 \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645", "terms.html"]]) {
      const a = document.createElement("a");
      a.textContent = title;
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener";
      row.append(a);
    }
    dialog.querySelector(".nativeFootnote").after(row);
  }
  function statusText(data) {
    if (!data?.active) return "";
    if (typeof window.VipClient?.summary === "function") return window.VipClient.summary(data);
    return "\u0628\u0644\u0633 \u0645\u0641\u0639\u0651\u0644";
  }
  function hasPrice(p) {
    return !!p && typeof p.priceString === "string" && p.priceString.trim().length > 0;
  }
  function tierIndex(amount) {
    return Math.max(0, Object.values(PRODUCTS).filter((p) => p.kind === "gold").findIndex((p) => p.baseGold === amount));
  }
  async function renderGold(wrap) {
    const gen = ++renderEpoch, uid = user()?.uid;
    wrap.textContent = "\u062C\u0627\u0631\u064D \u062A\u062D\u0645\u064A\u0644 \u0623\u0633\u0639\u0627\u0631 \u0645\u062A\u062C\u0631 \u062C\u0647\u0627\u0632\u0643\u2026";
    try {
      if (!await availability()) {
        if (gen === renderEpoch && uid === user()?.uid && wrap.isConnected) wrap.textContent = "\u0628\u0627\u0642\u0627\u062A \u0627\u0644\u0630\u0647\u0628 \u0642\u0631\u064A\u0628\u064B\u0627";
        return;
      }
      const [catalog, products] = await Promise.all([api("/commerce"), client().list("gold")]);
      if (gen !== renderEpoch || uid !== user()?.uid || !wrap.isConnected) return;
      wrap.replaceChildren();
      for (const p of catalog.packages) {
        const id = Object.keys(PRODUCTS).find((id2) => PRODUCTS[id2].tierKey === p.key), store = products.find((x) => x.identifier === id);
        const b = document.createElement("button");
        b.type = "button";
        b.className = "uiGoldPackage gcPackage";
        b.disabled = !hasPrice(store);
        const name = document.createElement("strong"), price = document.createElement("span");
        name.textContent = number(p.gold) + " \u0630\u0647\u0628";
        price.className = "uiGoldPackagePrice";
        price.textContent = hasPrice(store) ? displayPrice(store) : "\u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u062D\u0627\u0644\u064A\u064B\u0627";
        b.append(name, price);
        b.onclick = () => openGold(p.key);
        wrap.append(b);
      }
    } catch (e) {
      if (gen !== renderEpoch || uid !== user()?.uid || !wrap.isConnected) return;
      wrap.textContent = e.message;
      const retry = document.createElement("button");
      retry.className = "btn";
      retry.textContent = "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629";
      retry.onclick = () => renderGold(wrap);
      wrap.append(retry);
    }
  }
  async function openGold(key) {
    const ctx = shell();
    state("\u0646\u062C\u0647\u0651\u0632 \u0628\u0627\u0642\u062A\u0643", "\u0646\u062D\u0645\u0651\u0644 \u0627\u0644\u0633\u0639\u0631 \u0645\u0646 \u0645\u062A\u062C\u0631 Apple\u2026", "wait");
    try {
      await ready();
      const [catalog, products] = await Promise.all([api("/commerce"), client().list("gold")]);
      if (!live(ctx)) return;
      const pkg = catalog.packages.find((x) => x.key === key);
      const id = Object.keys(PRODUCTS).find((id2) => PRODUCTS[id2].tierKey === key), p = products.find((x) => x.identifier === id);
      if (!pkg || !hasPrice(p)) throw Error("\u0627\u0644\u0628\u0627\u0642\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0641\u064A \u0645\u062A\u062C\u0631 \u062C\u0647\u0627\u0632\u0643.");
      const flight = route() === routes.FLIGHT;
      state(number(pkg.gold) + " \u0630\u0647\u0628", flight ? "\u0639\u0645\u0644\u064A\u0629 \u0627\u062E\u062A\u0628\u0627\u0631 \u0628\u0644\u0627 \u062E\u0635\u0645 \u0645\u0627\u0644\u064A. \u064A\u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u0644\u062D\u0633\u0627\u0628 \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u0645\u0639\u062A\u0645\u062F \u0641\u0642\u0637." : "\u0627\u0633\u062A\u062E\u062F\u0645 \u0630\u0647\u0628\u0643 \u0641\u064A \u0627\u0644\u062C\u0644\u0633\u0627\u062A \u0648\u0627\u0644\u062C\u0648\u0627\u0643\u0631 \u0648\u0627\u0644\u062E\u0644\u0641\u064A\u0627\u062A.", "gold", tierIndex(pkg.gold));
      detail("\u0646\u0648\u0639 \u0627\u0644\u0634\u0631\u0627\u0621", "\u062F\u0641\u0639\u0629 \u0648\u0627\u062D\u062F\u0629");
      detail(flight ? "\u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u0645\u0639\u0631\u0648\u0636" : "\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A", displayPrice(p));
      action("\u0634\u0631\u0627\u0621 \xB7 " + displayPrice(p), () => buy(p, ctx));
      action("\u0631\u062C\u0648\u0639", close, true);
      if (!flight) foot("\u062A\u064F\u0636\u0627\u0641 \u0643\u0645\u064A\u0629 \u0627\u0644\u0628\u0627\u0642\u0629 \u0628\u0639\u062F \u0627\u0644\u062A\u0623\u0643\u064A\u062F.");
    } catch (e) {
      if (live(ctx)) unavailable(e);
    }
  }
  function protectedMembership(data) {
    const service = route();
    if (!service) return true;
    const verified = service !== routes.SANDBOX ? data.iosStoreV1 === true : data.iosStoreV1 === void 0 && applePlan(data.plan);
    return data.active && (data.store !== "app_store" || !verified || data.gracePeriod === true);
  }
  function showPlan(p, info, ctx, active, enabled) {
    if (!live(ctx)) return;
    const changing = !!active.active;
    const now = window.VipClient.now();
    const estimate = window.PlusPeriod.preview(info.plan, active, now);
    const eligible = route() !== routes.SANDBOX ? !!estimate : !changing || !protectedMembership(active) && active.plan !== info.plan && (active.accessUntil ?? active.expiresAt) > now;
    state(info.title + " \u0645\u0646 \u0628\u0644\u0633", changing ? "\u062A\u0633\u062A\u0645\u0631 \u0628\u0627\u0642\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u062D\u062A\u0649 \u064A\u062D\u064A\u0646 \u0627\u0644\u062A\u062C\u062F\u064A\u062F." : "\u0645\u0632\u0627\u064A\u0627 \u0639\u0636\u0648\u064A\u062A\u0643 \u0641\u064A \u0628\u0644\u0633", "plus");
    const note = document.createElement("p");
    note.className = "mjPreview";
    note.textContent = estimate || "\u062A\u062D\u062F\u0651\u062F Apple \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0646\u062A\u0647\u0627\u0621 \u0639\u0646\u062F \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643.";
    dialog.querySelector(".nativeDetails").append(note);
    benefits();
    if (enabled && hasPrice(p) && eligible) {
      detail("\u0633\u0639\u0631 \u0627\u0644\u062A\u062C\u062F\u064A\u062F", displayPrice(p) + " / " + info.period);
      action((changing ? "\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0645\u062F\u0629" : "\u0627\u0634\u062A\u0631\u0627\u0643") + " \xB7 " + displayPrice(p), () => buy(p, ctx, active));
      foot("\u0627\u0634\u062A\u0631\u0627\u0643 \u064A\u062A\u062C\u062F\u062F \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0643\u0644 " + info.period + " \u062D\u062A\u0649 \u062A\u0644\u063A\u064A\u0647 \u0641\u064A \u0625\u0639\u062F\u0627\u062F\u0627\u062A Apple. \u064A\u0638\u0647\u0631 \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u0645\u0624\u0643\u062F \u0641\u064A \u0645\u0644\u0641\u0643 \u0627\u0644\u0634\u062E\u0635\u064A.");
    } else foot("\u0627\u0644\u0634\u0631\u0627\u0621 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u062D\u0627\u0644\u064A\u064B\u0627.");
    action("\u0631\u062C\u0648\u0639", openVip, true);
    legal();
  }
  async function openVip() {
    const ctx = shell();
    state("\u0645\u062C\u0627\u0628\u064A\u062F \u0628\u0644\u0633", "\u0646\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0627\u0644\u0629 \u0639\u0636\u0648\u064A\u062A\u0643\u2026", "wait");
    try {
      const [{ enabled, canRestore }, active] = await Promise.all([readiness(), window.VipClient.refresh(true)]);
      if (!live(ctx)) return;
      if (!active || active.ready === false || typeof active.active !== "boolean") throw Error("\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0639\u0636\u0648\u064A\u0629. \u062D\u0627\u0648\u0644 \u0645\u0646 \u062C\u062F\u064A\u062F.");
      if (protectedMembership(active)) {
        state("\u0639\u0636\u0648\u064A\u062A\u0643 \u0641\u064A \u0628\u0644\u0633", statusText(active), "plans");
        benefits();
        foot(active.gracePeriod ? "\u0631\u0627\u062C\u0639 \u0648\u0633\u064A\u0644\u0629 \u0627\u0644\u062F\u0641\u0639 \u0641\u064A \u062D\u0633\u0627\u0628 Apple." : "\u062A\u0633\u062A\u0645\u0631 \u0639\u0636\u0648\u064A\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0628\u0645\u0632\u0627\u064A\u0627\u0647\u0627 \u0648\u0645\u062F\u062A\u0647\u0627. \u0644\u0627 \u062A\u062D\u062A\u0627\u062C \u0625\u0644\u0649 \u0627\u0634\u062A\u0631\u0627\u0643 \u0625\u0636\u0627\u0641\u064A.");
        action("\u0625\u063A\u0644\u0627\u0642", close, true);
        return;
      }
      const products = enabled ? await client().list("vip") : [];
      if (!live(ctx)) return;
      state(active.active ? "\u0639\u0636\u0648\u064A\u062A\u0643 \u0641\u064A \u0628\u0644\u0633" : "\u0627\u062E\u062A\u0631 \u0645\u062F\u0629 \u0628\u0644\u0633", active.active ? statusText(active) : "\u0627\u062E\u062A\u0631 \u0627\u0644\u0645\u062F\u0629 \u0644\u062A\u0631\u0649 \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u0645\u062A\u0648\u0642\u0639", "plans");
      benefits();
      for (const [id, info] of Object.entries(PRODUCTS).filter(([, p]) => p.kind === "vip")) {
        const p = products.find((p2) => p2.identifier === id);
        const selected = active.active && active.plan === info.plan;
        const b = action(info.title, () => showPlan(p, info, ctx, active, enabled), !enabled);
        b.classList.add("mjDuration");
        b.disabled = selected || enabled && !hasPrice(p);
        if (selected) b.setAttribute("aria-current", "true");
        const price = document.createElement("bdi");
        price.textContent = enabled && hasPrice(p) ? displayPrice(p) : "\u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u062D\u0627\u0644\u064A\u064B\u0627";
        const period = document.createElement("strong");
        period.textContent = info.title + (selected ? " \xB7 \u0627\u0644\u062D\u0627\u0644\u064A\u0629" : "");
        b.replaceChildren(period, price);
      }
      if (canRestore) action("\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A", () => restore(ctx), true);
      foot(!enabled ? "\u0627\u0644\u0634\u0631\u0627\u0621 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u062D\u0627\u0644\u064A\u064B\u0627." : active.active ? "\u062A\u064F\u062F\u0627\u0631 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643\u0627\u062A \u0645\u0646 \u0625\u0639\u062F\u0627\u062F\u0627\u062A Apple." : "\u0631\u0627\u062C\u0639 \u0627\u0644\u0633\u0639\u0631 \u0642\u0628\u0644 \u0627\u0644\u062F\u0641\u0639. \u064A\u062A\u062C\u062F\u062F \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u062D\u062A\u0649 \u062A\u0644\u063A\u064A\u0647 \u0645\u0646 \u0625\u0639\u062F\u0627\u062F\u0627\u062A Apple.");
      legal();
    } catch (e) {
      if (live(ctx)) unavailable(e);
    }
  }
  async function showResult(results, ctx) {
    if (!live(ctx)) return true;
    const match = results.find((r) => r.transactionId === ctx.tx && r.status !== "awaiting_confirmation");
    if (match && ["refund_review", "subscription_cancelled"].includes(match.status)) {
      state("\u0631\u0627\u062C\u0639 \u062D\u0627\u0644\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0629", "\u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0645\u0633\u062C\u0651\u0644\u0629 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0623\u0648 \u0627\u0644\u0625\u0644\u063A\u0627\u0621. \u0645\u0627 \u062A\u062D\u062A\u0627\u062C \u062A\u062F\u0641\u0639 \u0645\u0631\u0629 \u062B\u0627\u0646\u064A\u0629.");
      action("\u0625\u063A\u0644\u0627\u0642", close);
      return true;
    }
    if (ctx.kind === "gold" && ctx.tx && match?.status === "test_confirmed" && match.productId === ctx.productId && route() === routes.FLIGHT) {
      state("\u0646\u062C\u062D\u062A \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631", "\u062A\u0623\u0643\u0651\u062F \u0627\u0644\u0625\u064A\u0635\u0627\u0644 \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A. \u0644\u0645 \u064A\u062A\u063A\u064A\u0651\u0631 \u0631\u0635\u064A\u062F\u0643 \u0627\u0644\u062D\u0642\u064A\u0642\u064A.");
      action("\u0625\u063A\u0644\u0627\u0642", close);
      return true;
    }
    if (ctx.kind === "gold" && ctx.tx && match?.status === "completed" && match.kind === "gold" && Number.isSafeInteger(match.gold) && match.gold > 0) {
      state("\u0648\u0635\u0644 \u0630\u0647\u0628\u0643!", "\u0623\u064F\u0636\u064A\u0641 \u0625\u0644\u0649 \u062D\u0633\u0627\u0628\u0643", "received", tierIndex(match.gold));
      const amount = document.createElement("bdi");
      amount.className = "mjAmount";
      amount.textContent = "+" + number(match.gold);
      amount.setAttribute("aria-label", number(match.gold) + " \u0630\u0647\u0628");
      dialog.querySelector(".nativeDetails").append(amount);
      if (Number.isSafeInteger(match.wallet?.gold)) detail("\u0631\u0635\u064A\u062F \u0627\u0644\u0630\u0647\u0628", number(match.wallet.gold));
      action("\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0645\u062C\u0644\u0633", close);
      return true;
    }
    if (ctx.kind === "vip") {
      const data = await window.VipClient.refresh(true);
      if (!live(ctx)) return true;
      if (!data?.active || data.ready === false) return false;
      if (data.plan === ctx.plan) {
        state("\u0639\u0636\u0648\u064A\u062A\u0643 \u0645\u0641\u0639\u0651\u0644\u0629", statusText(data), "activated");
        benefits();
        action("\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0645\u062C\u0644\u0633", close);
        return true;
      }
      if (data.planChangePending === true) {
        state("\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0645\u062F\u0629 \u0639\u0646\u062F \u0627\u0644\u062A\u062C\u062F\u064A\u062F", statusText(data), "plus");
        action("\u062A\u0645", close);
        foot("\u062A\u0633\u062A\u0645\u0631 \u0645\u0632\u0627\u064A\u0627 \u0628\u0627\u0642\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0625\u0644\u0649 \u0645\u0648\u0639\u062F \u0627\u0644\u062A\u062C\u062F\u064A\u062F. \u0631\u0627\u062C\u0639 \u0627\u0644\u0645\u062F\u0629 \u0627\u0644\u0645\u0642\u0628\u0644\u0629 \u0644\u062F\u0649 Apple.");
        return true;
      }
    }
    return false;
  }
  async function confirm(ctx, initial = []) {
    if (!live(ctx) || ctx.checking) return;
    ctx.checking = true;
    try {
      if (!ctx.tx && ctx.kind === "gold") {
        state("\u0637\u0644\u0628\u0643 \u0642\u064A\u062F \u0627\u0644\u062A\u062D\u0642\u0642", route() === routes.FLIGHT ? "\u0646\u0646\u062A\u0638\u0631 \u0625\u064A\u0635\u0627\u0644 \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631 \u0645\u0646 Apple. \u0644\u0627 \u062A\u062D\u062A\u0627\u062C \u0625\u0644\u0649 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0629." : "\u0646\u0646\u062A\u0638\u0631 \u0625\u064A\u0635\u0627\u0644 Apple. \u0628\u0639\u062F \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \u064A\u064F\u0636\u0627\u0641 \u0627\u0644\u0630\u0647\u0628 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627. \u062A\u0642\u062F\u0631 \u062A\u062D\u062F\u0651\u062B \u0627\u0644\u0631\u0635\u064A\u062F \u0628\u062F\u0648\u0646 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062F\u0641\u0639.");
        action("\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0631\u0635\u064A\u062F", async () => {
          if (!live(ctx)) return;
          state("\u0646\u0631\u0627\u062C\u0639 \u0631\u0635\u064A\u062F\u0643", "\u0646\u062A\u062D\u0642\u0642 \u0645\u0646 \u0622\u062E\u0631 \u0631\u0635\u064A\u062F \u0645\u062D\u0641\u0648\u0638\u2026", "wait");
          try {
            await freshGold();
            if (!live(ctx)) return;
            refreshHome();
            state("\u0631\u0635\u064A\u062F \u0627\u0644\u0630\u0647\u0628", "\u0625\u0630\u0627 \u0643\u0627\u0646\u062A \u0645\u0648\u0627\u0641\u0642\u0629 Apple \u0645\u0639\u0644\u0651\u0642\u0629\u060C \u0627\u0646\u062A\u0638\u0631 \u062A\u0623\u0643\u064A\u062F\u0647\u0627 \u0642\u0628\u0644 \u062A\u0643\u0631\u0627\u0631 \u0627\u0644\u0634\u0631\u0627\u0621.");
            if (typeof ST !== "undefined") detail("\u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u062D\u0627\u0644\u064A", number(ST.n("gold")));
          } catch {
            if (!live(ctx)) return;
            state("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0631\u0635\u064A\u062F", "\u0631\u0627\u062C\u0639 \u0631\u0635\u064A\u062F\u0643 \u0639\u0646\u062F \u0639\u0648\u062F\u0629 \u0627\u0644\u0627\u062A\u0635\u0627\u0644.");
          }
          action("\u0625\u063A\u0644\u0627\u0642", close);
        });
        action("\u0644\u0627\u062D\u0642\u064B\u0627", close, true);
        return;
      }
      state("\u0646\u062A\u062D\u0642\u0642 \u0645\u0646 \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u0634\u0631\u0627\u0621", "\u062A\u0642\u062F\u0631 \u062A\u063A\u0644\u0642 \u0627\u0644\u0646\u0627\u0641\u0630\u0629. \u0644\u0627 \u062A\u0639\u0650\u062F \u0627\u0644\u062F\u0641\u0639 \u0644\u0646\u0641\u0633 \u0627\u0644\u0639\u0645\u0644\u064A\u0629.", "wait");
      for (let i = 0; i < 6 && live(ctx); i++) {
        try {
          const results = i === 0 && initial.length ? initial : ctx.tx && !ctx.recorded ? await client().resume(ctx.tx, ctx.productId) : [];
          if (results.some((r) => r.transactionId === ctx.tx && r.status === "subscription_recorded")) ctx.recorded = true;
          if (await showResult(results, ctx)) return;
        } catch (_) {
        }
        if (i < 5 && live(ctx)) await new Promise((r) => setTimeout(r, 4e3));
      }
      if (live(ctx)) {
        state("\u0637\u0644\u0628\u0643 \u0642\u064A\u062F \u0627\u0644\u062A\u062D\u0642\u0642", ctx.kind === "vip" ? "\u062A\u0638\u0647\u0631 \u0627\u0644\u0645\u062F\u0629 \u0639\u0646\u062F \u062A\u0623\u0643\u064A\u062F\u0647\u0627. \u0625\u0630\u0627 \u063A\u064A\u0651\u0631\u062A \u0627\u0644\u0628\u0627\u0642\u0629 \u0641\u0642\u062F \u064A\u0628\u062F\u0623 \u0627\u0644\u062A\u063A\u064A\u064A\u0631 \u0639\u0646\u062F \u0627\u0644\u062A\u062C\u062F\u064A\u062F. \u0644\u0627 \u062A\u0643\u0631\u0631 \u0627\u0644\u062F\u0641\u0639." : "\u0644\u0645 \u064A\u0635\u0644 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0634\u062D\u0646\u0629 \u0628\u0639\u062F. \u0645\u0627 \u062A\u062D\u062A\u0627\u062C \u062A\u062F\u0641\u0639 \u0645\u0631\u0629 \u062B\u0627\u0646\u064A\u0629.");
        action("\u062A\u062D\u0642\u0642 \u0645\u062C\u062F\u062F\u064B\u0627", () => confirm(ctx));
        action("\u0644\u0627\u062D\u0642\u064B\u0627", close, true);
      }
    } finally {
      ctx.checking = false;
    }
  }
  async function buy(p, ctx, prior) {
    if (!live(ctx) || ctx.submitted || client().isBusy()) return;
    ctx.submitted = true;
    const product = PRODUCTS[p.identifier];
    ctx.kind = product.kind;
    ctx.plan = product.plan;
    ctx.productId = p.identifier;
    state("\u062C\u0627\u0631\u064D \u0641\u062A\u062D \u0627\u0644\u062F\u0641\u0639", "\u0631\u0627\u062C\u0639 \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644 \u0641\u064A \u0646\u0627\u0641\u0630\u0629 Apple\u2026", "wait");
    try {
      if (ctx.kind === "vip") {
        const current = await window.VipClient.refresh(true);
        if (!live(ctx)) return;
        if (!current || current.ready === false || typeof current.active !== "boolean") throw Error("\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0639\u0636\u0648\u064A\u062A\u0643.");
        if (protectedMembership(current) || current.active !== prior?.active || current.active && (current.plan === ctx.plan || current.plan !== prior.plan)) return openVip();
      }
      const r = await client().purchase(p, (tx) => {
        ctx.tx = tx;
      });
      if (!live(ctx)) return;
      if (r.status === "cancelled") {
        state("\u0623\u064F\u0644\u063A\u064A\u062A \u0627\u0644\u0639\u0645\u0644\u064A\u0629", "\u0644\u0645 \u064A\u0643\u062A\u0645\u0644 \u0627\u0644\u0634\u0631\u0627\u0621.");
        action("\u0625\u063A\u0644\u0627\u0642", close);
        return;
      }
      await confirm(ctx, [r]);
    } catch (e) {
      if (!live(ctx)) {
        if (ctx.generation === epoch) close();
        return;
      }
      if (ctx.tx) {
        state("\u0637\u0644\u0628\u0643 \u0642\u064A\u062F \u0627\u0644\u062A\u062D\u0642\u0642", "\u0646\u062A\u062D\u0642\u0642 \u0645\u0646 \u0625\u064A\u0635\u0627\u0644\u0643. \u0644\u0627 \u062A\u062D\u062A\u0627\u062C \u0625\u0644\u0649 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062F\u0641\u0639.");
        action("\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A", () => confirm(ctx));
        action("\u0625\u063A\u0644\u0627\u0642", close, true);
      } else {
        state("\u062A\u0639\u0630\u0651\u0631 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0634\u0631\u0627\u0621", e?.message || "\u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u062B\u0645 \u0631\u0627\u062C\u0639 \u0627\u0644\u0628\u0627\u0642\u0629.");
        action("\u0625\u063A\u0644\u0627\u0642", close, true);
      }
    }
  }
  async function restore(ctx) {
    if (!live(ctx)) return;
    state("\u0646\u0633\u062A\u0639\u064A\u062F \u0627\u0634\u062A\u0631\u0627\u0643\u0643", "\u0646\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0627\u0644\u0629 \u0628\u0644\u0633 \u0644\u062F\u0649 Apple\u2026", "wait");
    try {
      const { canRestore } = await readiness();
      if (!live(ctx)) return;
      if (!canRestore) throw Error("\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u062D\u0627\u0644\u064A\u064B\u0627. \u062D\u0627\u0648\u0644 \u0644\u0627\u062D\u0642\u064B\u0627.");
      const status = await client().restore();
      if (!live(ctx)) return;
      const current = await window.VipClient.refresh(true);
      if (!live(ctx)) return;
      if (!current || current.ready === false || status.active !== current.active) throw Error("\u062D\u0627\u0644\u0629 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u062A\u062A\u062D\u062F\u0651\u062B \u0627\u0644\u0622\u0646. \u0623\u0639\u062F \u0627\u0644\u062A\u062D\u0642\u0642 \u0628\u0639\u062F \u0642\u0644\u064A\u0644.");
      state(current.active ? "\u0639\u0636\u0648\u064A\u062A\u0643 \u0645\u0641\u0639\u0651\u0644\u0629" : "\u0627\u0643\u062A\u0645\u0644\u062A \u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629", current.active ? statusText(current) : "\u0644\u0627 \u064A\u0638\u0647\u0631 \u0627\u0634\u062A\u0631\u0627\u0643 \u0646\u0634\u0637 \u062D\u0627\u0644\u064A\u064B\u0627. \u0625\u0630\u0627 \u0627\u0634\u062A\u0631\u064A\u062A \u0644\u0644\u062A\u0648\u060C \u0623\u0639\u062F \u0627\u0644\u062A\u062D\u0642\u0642 \u0628\u0639\u062F \u0642\u0644\u064A\u0644.", current.active ? "activated" : "info");
      action("\u062A\u0645", close);
      action("\u062A\u062D\u0642\u0642 \u0645\u062C\u062F\u062F\u064B\u0627", () => restore(ctx), true);
      foot("\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0628\u0644\u0633 \u0644\u0627 \u062A\u0636\u064A\u0641 \u0627\u0644\u0630\u0647\u0628 \u0645\u0631\u0629 \u062B\u0627\u0646\u064A\u0629.");
    } catch (e) {
      if (live(ctx)) unavailable(e);
    }
  }
  async function resume() {
    if (!native() || !user() || user().isAnonymous || !KEYS[platform()] || adapter?.isBusy()) return;
    try {
      if (!JSON.parse(localStorage.getItem(route().pending + user().uid) || "[]")?.length) return;
    } catch {
      return;
    }
    if (dialog && dialog.dataset.mode === "wait") return;
    const uid = user()?.uid, service = route();
    try {
      const enabled = await availability();
      if (service === route() && accountMatches(uid) && (enabled || service !== routes.SANDBOX)) await client().resume();
    } catch (_) {
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) resume();
  });
  async function launchOptions(uid) {
    if (platform() !== "ios" || !accountMatches(uid) || dialog || !await availability() || !accountMatches(uid)) return null;
    const status = await readMembership(uid);
    if (!accountMatches(uid) || status?.active !== false || !status.ready || status.gracePeriod || !Number.isSafeInteger(status.serverTime)) return null;
    const items = await client().list("vip");
    if (!accountMatches(uid) || dialog) return null;
    const plans = ["monthly", "quarterly", "yearly"].map((plan) => items.find((p) => PRODUCTS[p.identifier]?.kind === "vip" && PRODUCTS[p.identifier].plan === plan));
    if (!plans.every(hasPrice)) return null;
    const base = plans[0];
    return { at: status.serverTime, rows: plans.map((p, i) => {
      const months = [1, 3, 12][i], saving = i > 0 && base.currencyCode && p.currencyCode === base.currencyCode && Number.isFinite(base.price) && base.price > 0 && Number.isFinite(p.price) && p.price > 0 ? Math.floor(100 * (1 - p.price / (base.price * months)) + 1e-8) : 0;
      return { months, price: displayPrice(p), saving: saving > 0 && saving < 100 ? saving : 0 };
    }) };
  }
  window.NativeShop = { launchOptions, renderGold, openGold, openVip, resume, close, readMembership, accountMatches, statusTtl };
})();
/*! Bundled license information:

@capacitor/core/dist/index.js:
  (*! Capacitor: https://capacitorjs.com/ - MIT License *)
*/
