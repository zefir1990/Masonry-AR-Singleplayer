use mongodb::bson::{doc, DateTime};
use mongodb::{Collection, Database};

use crate::models::BuildingDocument;
use crate::settings::entity_units_to_degrees;

const COLLECTION_NAME: &str = "buildings";

#[derive(Debug, Clone)]
pub struct BuildingRepository {
    collection: Collection<BuildingDocument>,
}

pub struct BuildingBlueprint {
    pub uuid: String,
    pub name: String,
    pub owner_uuid: String,
    pub masonic_order: String,
    pub balance: f64,
    pub latitude: f64,
    pub longitude: f64,
}

impl BuildingRepository {
    pub fn new(database: &Database) -> Self {
        Self {
            collection: database.collection(COLLECTION_NAME),
        }
    }

    pub async fn create(&self, blueprint: BuildingBlueprint) -> Result<(), mongodb::error::Error> {
        let creation_date = DateTime::now();
        let document = BuildingDocument {
            uuid: blueprint.uuid,
            name: blueprint.name,
            owner_uuid: blueprint.owner_uuid,
            masonic_order: blueprint.masonic_order,
            entity_type: "building".to_string(),
            balance: blueprint.balance,
            latitude: blueprint.latitude,
            longitude: blueprint.longitude,
            creation_date,
            update_date: creation_date,
        };
        self.collection.insert_one(document).await?;
        Ok(())
    }

    pub async fn find_by_uuid(&self, uuid: &str) -> Result<Option<BuildingDocument>, mongodb::error::Error> {
        let filter = doc! { "uuid": uuid };
        self.collection.find_one(filter).await
    }

    pub async fn delete_by_uuid(&self, uuid: &str) -> Result<bool, mongodb::error::Error> {
        let filter = doc! { "uuid": uuid };
        let result = self.collection.delete_one(filter).await?;
        Ok(result.deleted_count > 0)
    }

    pub async fn set_name(&self, uuid: &str, name: &str) -> Result<(), mongodb::error::Error> {
        let filter = doc! { "uuid": uuid };
        let update = doc! { "$set": { "name": name } };
        self.collection.update_one(filter, update).await?;
        Ok(())
    }

    pub async fn count_within_distance(&self, latitude: f64, longitude: f64, distance_units: f64) -> Result<u64, mongodb::error::Error> {
        let degree_offset = entity_units_to_degrees(distance_units);
        let filter = doc! {
            "latitude": { "$gte": latitude - degree_offset, "$lte": latitude + degree_offset },
            "longitude": { "$gte": longitude - degree_offset, "$lte": longitude + degree_offset },
        };
        self.collection.count_documents(filter).await
    }

    pub async fn find_within_distance(&self, latitude: f64, longitude: f64, distance_units: f64) -> Result<Vec<BuildingDocument>, mongodb::error::Error> {
        let degree_offset = entity_units_to_degrees(distance_units);
        let filter = doc! {
            "latitude": { "$gte": latitude - degree_offset, "$lte": latitude + degree_offset },
            "longitude": { "$gte": longitude - degree_offset, "$lte": longitude + degree_offset },
        };
        let mut cursor = self.collection.find(filter).await?;
        let mut documents = Vec::new();
        while cursor.advance().await? {
            documents.push(cursor.deserialize_current()?);
        }
        Ok(documents)
    }
}
