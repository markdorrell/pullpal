declare module "*.json" {
    interface DiffSettings {
        exclusions: {
            files: string[];
            extensions: string[];
        };
    }
    
    const settings: DiffSettings;
    export default settings;
}
