import agility from '@agility/content-fetch'
import syncContentInternal from './methods/syncContent'
import clearSyncInternal from './methods/clearSync'
import syncPagesInternal from './methods/syncPages'
import runSyncInternal from './methods/runSync'

import { StoreInterface } from './store-interface'
import storeInterfaceFileSystem from './store-interface-filesystem'

function getSyncClient(userConfig) {
    validateConfigParams(userConfig);
    return createSyncClient(userConfig);
}

// `source` names the app that runs the sync ("nightly-build", "agility-cli/1.3.4") and is sent to
// the Fetch API as the Agility-Source header. At most 64 letters, digits, spaces and _ . : / -.
const SOURCE_HEADER = 'Agility-Source';
const SOURCE_PATTERN = /^[A-Za-z0-9 _.:/-]{0,64}$/;

function isValidSource(source) {
    return typeof source === 'string' && SOURCE_PATTERN.test(source);
}

function validateConfigParams(configParams) {

    if (!configParams.guid || configParams.guid.length == 0) {
        throw new TypeError('You must provide an guid.');
    } else if (!configParams.apiKey || configParams.apiKey.length == 0) {
        throw new TypeError('You must provide an access token.');
    } else if (configParams.source !== undefined && configParams.source !== null && !isValidSource(configParams.source)) {
        throw new TypeError('When specifying a source, it must be at most 64 characters of letters, digits, spaces and _ . : / -, i.e. "nightly-build".');
    } else {
        return;
    }
}

const defaultConfig = {
    region: null,
    baseUrl: null,
    isPreview: false,
    guid: null,
    apiKey: null,
    source: null,
    languages: [],
    channels: [],
    debug: false,
    logLevel: 'warning',
    store: {
        interface: storeInterfaceFileSystem,
        options: {
            rootPath: '.agility-files'
        }
    }
};

function createSyncClient(userConfig) {
    let config = {
        ...defaultConfig,
        ...userConfig

    }

    process.env.AGILITY_LOG_LEVEL = config.logLevel;

    const agilityClient = agility.getApi({
        guid: config.guid,
        apiKey: config.apiKey,
        isPreview: config.isPreview,
        debug: config.debug,
        baseUrl: config.baseUrl,
        region: config.region,
        // Sent through content-fetch's `headers` option, which every content-fetch version supports.
        headers: config.source ? { [SOURCE_HEADER]: config.source } : {}
    });


    //resolve the dependancy for store interface implementation (uses file-system by default)
    let store = config.store.interface;

    //set the sync storage interface provider, it will also validate it
    const storeInterface = new StoreInterface(store, config.store.options);


    const syncPages = (languageCode, token) => syncPagesInternal(languageCode, token, storeInterface, agilityClient);

    const syncContent = (languageCode, token) => syncContentInternal(languageCode, token, storeInterface, agilityClient);

    return {
        config,
        agilityClient,
        syncContent,
        syncPages,
        clearSync: () => clearSyncInternal(storeInterface),
        runSync: () => runSyncInternal(config, agilityClient, storeInterface, syncContent, syncPages),
        store: storeInterface
    }
}

// Export for ES modules
export { getSyncClient }

// Export for CommonJS - support both direct function call and .default.getSyncClient pattern
const syncClientExport = getSyncClient;
syncClientExport.getSyncClient = getSyncClient;
syncClientExport.default = { getSyncClient };

export default syncClientExport