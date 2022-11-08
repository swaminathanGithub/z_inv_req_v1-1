/* global _ */
sap.ui.define([
    "sap/ui/base/Object",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter"
], function(BaseObject, Filter, FilterOperator, Sorter) {
    
    return BaseObject.extend("sg.gov.jtc.JTC-InvoiceApp.service.InvCommonService", {

        constructor: function() {
            this.mAssets = new Map();
            this.model = new sap.ui.model.odata.v2.ODataModel({
                serviceUrl: "/sap/opu/odata/sap/ZMMP_INV_COMMON_SRV/",
                useBatch: true  //set to true for production
            });
        },

        destroy: function() {
            delete this._mAors;
        },

        // Retrieve Verifying Officers
        retrieveVerifyingOfficers: function(sInvoiceID, sPurchasingGroup) {
            const mParameters = {
                "InvoiceID": sInvoiceID,
                "PurchasingGroup": sPurchasingGroup
            };

            return new Promise((resolve, reject) => {
                this.model.callFunction("/RetrieveVerifyingOfficers", {
                    method: "GET",
                    urlParameters: mParameters,
                    success: (data, response) => {
                        resolve(data.results);
                    },
                    error: reject
                });
            });
        },

        // Retrieve Approving Authorities
        retrieveApprovingAuthorities: function(sInvoiceID, sPurchasingGroup) {
            const mParameters = {
                "InvoiceID": sInvoiceID,
                "PurchasingGroup": sPurchasingGroup
            };

            return new Promise((resolve, reject) => {
                this.model.callFunction("/RetrieveApprovingAuthorities", {
                    method: "GET",
                    urlParameters: mParameters,
                    success: (data, response) => {
                        resolve(data.results);
                    },
                    error: reject
                });
            });
        },

        // Retrieve Asset numbers
        retrieveAssets: function(sCompanyCode) {

            const aAssets = _.cloneDeep(this.mAssets.get(sCompanyCode));
            if (aAssets) {
                return Promise.resolve(aAssets);
            }

            return new Promise((resolve, reject) => {

                let aFilter = [];
                aFilter.push(new Filter("CompanyCode", FilterOperator.EQ, sCompanyCode));
                aFilter.push(new Filter("AssetLockIndicator", FilterOperator.EQ, false));
                let today = new Date();
                today.setHours(0, 0, 0, 0);

                this.model.read("/AssetSet", {
                    // urlParameters: {
                    // 	"$top": 5,
                    // 	"$skip": 1
                    // },
                    filters: aFilter,
                    success: (data, response) => {
                        //Filter date
                        let copy = data.results.filter(e => {
                            if (e.DeactivationDate === null || e.DeactivationDate > today) {
                                return true;
                            } else {
                                return false;
                            }
                        }).map(e => _.cloneDeep(e));

                        this.mAssets.set(sCompanyCode, copy);
                        resolve(copy);
                    },
                    error: reject
                });
            });
        },

        retrieveEstates: function(sCompanyCode) {
        	this._estatesCache = ""; //swami 20.09.2020 refresh
            if (!this._estatesCache) {
                this._estatesCache = new Map();
            }
            if (this._estatesCache.has(sCompanyCode)) {
                return Promise.resolve(this._estatesCache.get(sCompanyCode));
            }
            return new Promise((resolve, reject) => {
                this.model.callFunction("/RetrieveEstates", {
                    method: "GET",
                    urlParameters: {
                        CompanyCode: sCompanyCode
                    },
                    success: (data) => {
                        this._estatesCache.set(sCompanyCode, data.results);
                        resolve(data.results);
                    },
                    error: reject
                });
            });
        },

        retrieveBuildings: function(sCompanyCode, sEstate) {
        	this._buildingsCache = ""; //swami 20.09.2020 refresh
            if (!this._buildingsCache) {
                this._buildingsCache = new Map();
            }
            const resultsCache = this._buildingsCache;

            if (resultsCache.has(sCompanyCode + sEstate)) {
                return Promise.resolve(resultsCache.get(sCompanyCode + sEstate));
            }
            return new Promise((resolve, reject) => {
                this.model.callFunction("/RetrieveBuildings", {
                    method: "GET",
                    urlParameters: {
                        CompanyCode: sCompanyCode,
                        Estate: sEstate
                    },
                    success: (data) => {
                        resultsCache.set(sCompanyCode + sEstate, data.results);
                        resolve(data.results);
                    },
                    error: reject
                });
            });
        },

        retrieveLands: function(sCompanyCode, sEstate) {
        	
        	this._landsCache = ""; //swami 20.09.2020 refresh
            if (!this._landsCache) {
                this._landsCache = new Map();
            }
            const resultsCache = this._landsCache;

            if (resultsCache.has(sCompanyCode + sEstate)) {
                return Promise.resolve(resultsCache.get(sCompanyCode + sEstate));
            }
            return new Promise((resolve, reject) => {
                this.model.callFunction("/RetrieveLands", {
                    method: "GET",
                    urlParameters: {
                        CompanyCode: sCompanyCode,
                        Estate: sEstate
                    },
                    success: (data) => {
                    	
                        resultsCache.set(sCompanyCode + sEstate, data.results);
                        resolve(data.results);
                    },
                    error: reject
                });
            });
        },

        retrieveRentalObjects: function(sCompanyCode, sEstate) {
        	this._rentalObjectCache = ""; //swami 20.09.2020 refresh
            if (!this._rentalObjectCache) {
                this._rentalObjectCache = new Map();
            }
            const resultsCache = this._rentalObjectCache;

            if (resultsCache.has(sCompanyCode + sEstate)) {
                return Promise.resolve(resultsCache.get(sCompanyCode + sEstate));
            }
            return new Promise((resolve, reject) => {
                this.model.callFunction("/RetrieveRentalObjects", {
                    method: "GET",
                    urlParameters: {
                        CompanyCode: sCompanyCode,
                        Estate: sEstate
                    },
                    success: (data) => {
                        resultsCache.set(sCompanyCode + sEstate, data.results);
                        resolve(data.results);
                    },
                    error: reject
                });
            });
        },

        /////
        // Retrieve tax code mapping
        retrieveTaxCodeMap: function () {
            return new Promise((resolve, reject) => {
                this.model.read("/TaxCodeMapSet", {
                    success: (data, response) => {
                        resolve(data.results.map(o => _.omit(o, "__metadata")));
                    },
                    error: reject
                });
            });
        },

        //***
        // Retrieve company codes
        //***
        retrieveCompanyCodes: function () {
            return new Promise((resolve, reject) => {
                this.model.callFunction("/RetrieveCompanyCodes", {
                    method: "GET",
                    success: (data, response) => {
                        resolve(data.results);
                    },
                    error: reject
                });
            });
        },
        
        //***
        // Retrieve common values - swami 15.09.2020
        //***
        retrieveCommonValues: function () {
            return new Promise((resolve, reject) => {
                this.model.callFunction("/RetrieveCommonValues", {
                    method: "GET",
                    success: (data, response) => {
                        resolve(data.results);
                    },
                    error: reject
                });
            });
        },        

		//Swami 01.10.2020 pur grp parameter is added
        retrieveAors: function(sInvoiceID, sPurGrp) {
            return new Promise((resolve, reject) => {
            	//  { I-MOD006 Start of changes CHOUDHURIB 
            	this.prevPurchGrp = sPurGrp;
            	if (this.newPurchGr !== sPurGrp) {
            		this._mAors = undefined;
            		this.newPurchGr = this.prevPurchGrp;
            	}
            	// End of Changes CHOUDHURIB I-MOD006 }
                if (!this._mAors) {
                    this._mAors = new Map();
                }
                const mAors = this._mAors;
                if (mAors.has(sInvoiceID)) {
                    resolve(mAors.get(sInvoiceID));
                }

				//Swami 01.10.2020 filter for pur grp parameter
				let aFinalFilter = [new Filter("Ekgrp", FilterOperator.EQ, sPurGrp)];
				
                this.model.read("/VHAorSet", {
                	filters: aFinalFilter,
                    success: (data) => {
                        mAors.set(sInvoiceID, data.results);
                        resolve(mAors.get(sInvoiceID));
                    },
                    error: reject
                });
            });
        },

        retrieveFundCategories: function(sAorNo) {
            return new Promise((resolve, reject) => {
                if (!this._mFundCategories) {
                    this._mFundCategories = new Map();
                }
                const mFundCategories = this._mFundCategories;
                if (mFundCategories.has(sAorNo)) {
                    resolve(mFundCategories.get(sAorNo));
                }

                this.model.callFunction("/RetrieveFundCategories", {
                    method: "GET",
                    urlParameters: {
                        AorNo: sAorNo
                    },
                    success: (data) => {
                        mFundCategories.set(sAorNo, data.results);
                        resolve(mFundCategories.get(sAorNo));
                    },
                    error: reject
                });

            });
        },

        retrieveGLAccounts: function (sCompanyCode) {
            return new Promise((resolve, reject) => {
                if (!this._mGlAccounts) {
                    this._mGlAccounts = new Map();
                }
                const mGlAccounts = this._mGlAccounts;
                if (mGlAccounts.has(sCompanyCode)) {
                    resolve(mGlAccounts.get(sCompanyCode));
                    return;
                }

                this.model.callFunction("/RetrieveValidGLAccounts", {
                    method: "GET",
                    urlParameters: {
                        CompanyCode: sCompanyCode
                    },
                    success: (data) => {
                        mGlAccounts.set(sCompanyCode, data.results);
                        resolve(mGlAccounts.get(sCompanyCode));
                    },
                    error: reject
                });
            });
        },

        retrieveCostCenters: function (sCompanyCode) {
            return new Promise((resolve, reject) => {
                if (!this._mCostCenters) {
                    this._mCostCenters = new Map();
                }
                const mCostCenters = this._mCostCenters;
                if (mCostCenters.has(sCompanyCode)) {
                    resolve(mCostCenters.get(sCompanyCode));
                    return;
                }

                let aFilter = [];
                if (sCompanyCode) {
                    aFilter.push(new Filter('CompanyCode', FilterOperator.EQ, sCompanyCode));
                }

                // Read from backend
                this.model.read("/VHCostCenterSet", {
                    filters: aFilter,
                    success: (data) => {
                        mCostCenters.set(sCompanyCode, data.results);
                        resolve(mCostCenters.get(sCompanyCode));
                    },
                    error: reject
                });
            });
        },
		
        retrieveExpenseTypes: function () {
            return new Promise((resolve, reject) => {
                this.model.read("/ExpenseTypeSet", {
                    success: data => {
                        const aExpenseTypes = data.results.map(o => {
                            let out =_.pick(o, ["expenseType", "subExpenseType"]);
                            out.key = out.expenseType + "@" + out.subExpenseType;
                            return out;
                        });
                        resolve(aExpenseTypes);
                    },
                    error: reject
                });
            });
        },
		
		//BOI Swami 03.07.2020 expensive type and sub types from 2 different table instead of single table as requeted by user. commented above
		retrieveExpTypes: function () {
            return new Promise((resolve, reject) => {
                this.model.read("/ExpTypeSet", {  
                    success: data => {
                        const aExpTypes = data.results.map(o => {
                            let out = _.pick(o, ["ExpenseType"]);
                            out.key = out.ExpType;
                            return out;
                        });
                        resolve(aExpTypes);
                    },
                    error: reject
                });
            });
        },        
        retrieveSubexpTypes: function () {
            return new Promise((resolve, reject) => {
                this.model.read("/SubExpenseTypeSet", {  
                    success: data => {
                        const aSubexpenseTypes = data.results.map(o => {
                            let out = _.pick(o, ["SubexpenseType"]);
                            out.key = out.SubexpenseType;
                            return out;
                        });
                        resolve(aSubexpenseTypes);
                    },
                    error: reject
                });
            });
        },
        //EOI Swami 03.07.2020 expensive type and sub types from 2 different table instead oof single table as requeted by user
        
        //***
        // Retrieve Status Texts
        //***
        retrieveStatuses: function () {
            return new Promise((resolve, reject) => {
                const aFilter = [];
                aFilter.push(new Filter("DomainName", FilterOperator.EQ, "ZPR_INVSTATUS"));
                aFilter.push(new Filter("Language", FilterOperator.EQ, "EN"));

				//Swami 09.10.2020 follow ecc sort order and valid status
                var orFilter = [];
                orFilter.push(new Filter("Description", FilterOperator.NE,
                    "Deleted"));
                orFilter.push(new Filter("Description", FilterOperator.NE,
                    "Error"));
                aFilter.push(new Filter(orFilter, true));
                //let aSorter = [new Sorter("Description")];
                

                this.model.read("/DomainFixedValueSet", {
                    filters: aFilter,
                    //sorters: aSorter, //swami 12.10.2020 hold as requested
                    success: (data, response) => {
                        if (data.results.length > 0) {
                            let aStatuses = data.results.map(v => {
                                return {
                                    Status: v.DomainValue,
                                    StatusText: v.Description
                                };
                            });
                            // aStatuses.push({
                            //     Status: "ALL",
                            //     StatusText: "All statuses"
                            // });
                            resolve(aStatuses);
                            return;
                        }
                        resolve([]);
                    },
                    error: reject
                });
            });
        },

        retrievePromptUsers: function () {
            return new Promise((resolve, reject) => {
                this.model.read("/PromptUserSet", {
                    success: (data, response) => {
                        if (data.results.length > 0) {
                            let aUsers = data.results.map(v => {
                                return {
                                    FullName: v.FullName || v.UserID,
                                    UserID: v.UserID
                                };
                            });
                            aUsers = _.filter(aUsers, (obj) => {
                                return !_.isEmpty(obj.UserID);
                            });
                            let aSortedUsers = _.sortBy(aUsers, ["FullName"]);
                            // aSortedUsers = _.concat({
                            //     FullName: "Any requestor",
                            //     UserID: "ALLUSERS"
                            // }, aSortedUsers);
                            resolve(aSortedUsers);
                            return;
                        }
                        resolve([]);
                    },
                    error: reject
                });
            });
        },

        //////////////////
        // Account Assignment Values
        retrieveAccountAssignments: function () {
            return new Promise((resolve, reject) => {
                const aFilter = [];

                aFilter.push(new Filter("DomainName", FilterOperator.EQ, "ZPR_ACCT_ASSIGNMENT"));
                aFilter.push(new Filter("Language", FilterOperator.EQ, "EN"));

                this.model.read("/DomainFixedValueSet", {
                    filters: aFilter,
                    success: (data, response) => {
                        resolve(data.results.map(o => _.omit(o, "__metadata")));
                    },
                    error: reject
                });
            });
        },

        //***
        // Retrieve Invoice Types
        //***
        retrieveInvoiceTypes: function () {
            return new Promise((resolve, reject) => {
                const aFilter = [];
                aFilter.push(new Filter("DomainName", FilterOperator.EQ, "ZPR_TYPE"));
                aFilter.push(new Filter("Language", FilterOperator.EQ, "EN"));

                this.model.read("/DomainFixedValueSet", {
                    filters: aFilter,
                    success: (data, response) => {
                        const aInvoiceTypes = data.results.map(v => {
                            return {
                                InvoiceType: v.DomainValue,
                                InvoiceTypeDescription: v.Description
                            };
                        });
                        resolve(aInvoiceTypes);
                    },
                    error: reject
                });
            });
        },

        //***
        // Retrieve Invoice Categories
        //***
        retrieveInvoiceCategories: function () {
            return new Promise((resolve, reject) => {
                const aFilter = [];
                aFilter.push(new Filter("DomainName", FilterOperator.EQ, "ZPR_CATEGORY"));
                aFilter.push(new Filter("Language", FilterOperator.EQ, "EN"));

                this.model.read("/DomainFixedValueSet", {
                    filters: aFilter,
                    success: (data, response) => {
                        const aCategories = data.results.map(v => {
                            return {
                                InvoiceCategory: v.DomainValue,
                                InvoiceCategoryDescription: v.Description
                            };
                        });
                        resolve(aCategories);
                    },
                    error: reject
                });
            });
        }
    });
});