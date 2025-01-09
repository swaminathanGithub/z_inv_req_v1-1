/* global mobx */
/* global mobxUtils */
/* global _ */
/* global moment */
sap.ui.define([
    "sg/gov/jtc/JTC-InvoiceApp/libs/mobx.umd",
    "sg/gov/jtc/JTC-InvoiceApp/libs/lodash",
    "sg/gov/jtc/JTC-InvoiceApp/libs/moment",
    "sg/gov/jtc/JTC-InvoiceApp/service/InvMaintainService",
    "sg/gov/jtc/JTC-InvoiceApp/service/InvCommonService",
    "sap/m/MessageBox"
    //,"sg/gov/jtc/JTC-InvoiceApp/service/InvApprovalService" commented by swami on 28/5 as no in used InvApprovalService
], function(MobxJS, LodashJS, MomentJS, InvMaintainService, InvCommonService, MessageBox) {
    "use strict";

    const invMaintainService = new InvMaintainService();
    const invCommonService = new InvCommonService();
    //const invApprovalService = new InvApprovalService(); commented by swami on 28/5 as no in used

    const RootStore = {
        createAppStore: function() {
            const rootStore = this;
            //App state
            let dToday = new Date();
            dToday.setHours(8, 0, 0, 0);
            let d3MonthsAgo = moment().subtract(3, "months").toDate();
            d3MonthsAgo.setHours(8, 0, 0, 0);

            const _accountAssignments = mobxUtils.fromPromise(invCommonService.retrieveAccountAssignments());
            const _companyCodes = mobxUtils.fromPromise(invCommonService.retrieveCompanyCodes());
            const _invoiceCategories = mobxUtils.fromPromise(invCommonService.retrieveInvoiceCategories());
            const _invoiceTypes = mobxUtils.fromPromise(invCommonService.retrieveInvoiceTypes());
            const _taxCodes = mobxUtils.fromPromise(invCommonService.retrieveTaxCodeMap());

            /*Temporarily commented on 04.08.2020 as requested
            const _expenseTypes = mobxUtils.fromPromise(invCommonService.retrieveExpenseTypes());*/

            //BOI Swami 03.07.2020 expensive type and sub types from 2 different table instead of single table as requeted by user. commented above
            //Swami 04.08.2020 as requested by team
            const _expTypes = mobxUtils.fromPromise(invCommonService.retrieveExpTypes());
            const _subexpTypes = mobxUtils.fromPromise(invCommonService.retrieveSubexpTypes());

            //EOI Swami 03.07.2020 expensive type and sub types from 2 different table instead oof single table as requeted by user

            const _paymentMethods = mobxUtils.lazyObservable(sink => {
                RootStore.doAction({
                    action: "~COMMON~PAY_METHOD_VH",
                    subAction: "PAY_METHOD_VH",
                    actionParameters: {
                        GV_OK_CODE: ""
                    }
                }).then(oAction => {
                    const aPaymentMethods = RootStore.getActionField(oAction.responseData,
                        "GT_FIO_PAY_METHOD");
                    console.log("Payment Methods:", aPaymentMethods);
                    sink(aPaymentMethods);
                });
            }, []);

            const _specialGlIndicators = mobxUtils.lazyObservable(sink => {
                RootStore.doAction({
                    action: "~COMMON~SPECIAL_GL_INDICATOR_VH",
                    subAction: "SPECIAL_GL_INDICATOR_VH",
                    actionParameters: {
                        GV_OK_CODE: ""
                    }
                }).then(oAction => {
                    const aSpecialGlIndicators = RootStore.getActionField(oAction.responseData,
                        "GT_FIO_SPECIAL_GL_IND");
                    console.log("Special GL Indicators:", aSpecialGlIndicators);
                    sink(aSpecialGlIndicators);
                });
            }, []);

            const _purchasingGroups = mobxUtils.lazyObservable(sink => {
                RootStore.doAction({
                    action: "~COMMON~PURCH_GROUP_VH",
                    subAction: "PURCH_GROUP_VH",
                    actionParameters: {
                        GV_OK_CODE: ""
                    }
                }).then(oAction => {
                    const aPurchasingGroups = RootStore.getActionField(oAction.responseData,
                        "GT_VALID_EKGRP");
                    console.log("All purch groups:", aPurchasingGroups);
                    sink(aPurchasingGroups);
                });
            }, []);

            const _invoiceApprovingOfficersAll = mobxUtils.lazyObservable(sink => {
                RootStore.doAction({
                    action: "~COMMON~IAO_VH",
                    subAction: "IAO_VH",
                    actionParameters: {
                        GV_OK_CODE: ""
                    }
                }).then(oAction => {
                    const aIaoAll = RootStore.getActionField(oAction.responseData, "IAO_ALL");
                    console.log("All IAO:", aIaoAll);
                    sink(aIaoAll);
                });
            }, []);

            //  { I-MOD006 Start of changes CHOUDHURIB 
            // const _validpurchasingGroups = mobxUtils.lazyObservable(sink => {
            //     RootStore.doAction({
            //         action: "~COMMON~INVOICE_DETAILS",
            //         subAction: "~INVOICE_DETAILS~VALID_PURCH_GROUP_VH",
            //         actionParameters: {
            //             GV_OK_CODE: ""
            //         }
            //     }).then(oAction => {
            //         const aPurchasingGroups = RootStore.getActionField(oAction.responseData,
            //             "GT_VALID_PURCH_GRP");
            //         rootStore.appStore.defaultPurchaseGrp = aPurchasingGroups[0].ekgrp;
            //         sink(aPurchasingGroups);
            //     });
            // }, []);

            const _currency = mobxUtils.lazyObservable(sink => {
                RootStore.doAction({
                    action: "~COMMON~INVOICE_DETAILS",
                    subAction: "~INVOICE_DETAILS~CURR",
                    actionParameters: {
                        GV_OK_CODE: ""
                    }
                }).then(oAction => {
                    const aCurrency = RootStore.getActionField(oAction.responseData,
                        "GT_VALID_WAERS");
                    sink(aCurrency);
                });
            }, []);

            const _creditterm = mobxUtils.lazyObservable(sink => {
                RootStore.doAction({
                    action: "~COMMON~INVOICE_DETAILS",
                    subAction: "~INVOICE_DETAILS~CREDITTERM",
                    actionParameters: {
                        GV_OK_CODE: ""
                    }
                }).then(oAction => {
                    const acreditterm = RootStore.getActionField(oAction.responseData,
                        "GT_VALID_ZTERM");
                    sink(acreditterm);
                });
            }, []);

            const _status = mobxUtils.lazyObservable(sink => {
                RootStore.doAction({
                    action: "~COMMON~INVOICE_DETAILS",
                    subAction: "~INVOICE_DETAILS~STATUS",
                    actionParameters: {
                        GV_OK_CODE: ""
                    }
                }).then(oAction => {
                    const aStatus = RootStore.getActionField(oAction.responseData,
                        "GT_VALID_STATUS");
                    // console.log("All purch groups:", aStatus);
                    sink(aStatus);
                });
            }, []);

            // End of Changes CHOUDHURIB I-MOD006 }
            rootStore.appStore = mobx.observable({
                aux: {
                    accountAssignment: {
                        get accountAssignments() {
                            return _accountAssignments.value;
                        },

                        descriptionOf(accountAssignment) {
                            const o = _.find(this.accountAssignments, ["DomainValue", accountAssignment]);
                            if (o) {
                                return o.Description;
                            }
                            return accountAssignment;
                        }
                    },

                    approvingAuthorities: [],
                    approvingAuthoritiesAll: [],

                    companyCode: {
                        get companyCodes() {
                            return _companyCodes.value;
                        }
                    },

                    customerAccountingTaxCode: "",

                    /*					Temporarily commented on 04.08.2020 as requested
                                        get expenseTypesAll() {
                                            return _expenseTypes.case({
                                                pending: () => [],
                                                fulfilled: value => value
                                            });
                                        },*/

                    /*                    Temporarily commented on 04.08.2020 as requested by Pop Poh
                                        expenseTypesForDocument: [],
                                        get expenseTypes() {
                                            return this.expenseTypesForDocument.length > 0 ? this.expenseTypesForDocument : this.expenseTypesAll;
                                        },*/

                    //BOI Swami 03.07.2020 expensive type and sub types from 2 different table instead of single table as requeted by user. commented above
                    //new CR changes are commented as requested
                    get expTypesAll() {
                        return _expTypes.case({
                            pending: () => [],
                            fulfilled: value => value
                        });
                    },
                    get subexpTypesAll() {
                        return _subexpTypes.case({
                            pending: () => [],
                            fulfilled: value => value
                        });
                    },
                    expTypesForDocument: [],

                    subexpTypesForDocument: [],
                    get expTypes() {
                        return this.expTypesForDocument.length > 0 ? this.expTypesForDocument : this.expTypesAll;
                    },
                    get subexpTypes() {
                        return this.subexpTypesForDocument.length > 0 ? this.subexpTypesForDocument : this.subexpTypesAll;
                    },
                    //EOI Swami 03.07.2020 expensive type and sub types from 2 different table instead oof single table as requeted by user

                    get invoiceApprovingOfficersAll() {
                        return _invoiceApprovingOfficersAll.current();
                    },

                    invoiceCategory: {
                        get invoiceCategories() {
                            return _invoiceCategories.value;
                        },

                        descriptionOf(category) {
                            const oInvCategory = _.find(this.invoiceCategories, ["InvoiceCategory", category]);
                            return oInvCategory ? oInvCategory.InvoiceCategoryDescription : category;
                        }
                    },

                    invoiceType: {
                        get invoiceTypes() {
                            return _invoiceTypes.value;
                        },

                        descriptionOf(invoiceType) {
                            const oInvoiceType = _.find(this.invoiceTypes, ["InvoiceType", invoiceType]);
                            return oInvoiceType ? oInvoiceType.InvoiceTypeDescription : invoiceType;
                        }
                    },

                    get paymentMethods() {
                        return _paymentMethods.current();
                    },

                    get purchasingGroups() {
                        return _purchasingGroups.current();
                    },

                    //  { I-MOD006 Start of changes CHOUDHURIB 
                    // get validpurchasingGroups() {
                    //     return _validpurchasingGroups.current();
                    // },

                    get currency() {
                        return _currency.current();
                    },

                    get creditterm() {
                        return _creditterm.current();
                    },

                    get status() {
                        return _status.current();
                    },

                    // get validcompanyCode() {
                    //     return _validcompanyCode.current();
                    // },

                    // End of Changes CHOUDHURIB I-MOD006 }

                    get specialGlIndicators() {
                        return _specialGlIndicators.current();
                    },

                    taxCode: {
                        get taxCodes() {
                            return _taxCodes.case({
                                pending: () => [],
                                fulfilled: value => (value)
                            });
                        },

                        get fuse() {
                            return _taxCodes.case({
                                pending: () => undefined,
                                fulfilled: aTaxCodes => {
                                    return new Fuse(aTaxCodes, {
                                        shouldSort: true,
                                        tokenize: true,
                                        matchAllTokens: true,
                                        threshold: 0.6,
                                        location: 0,
                                        distance: 100,
                                        maxPatternLength: 32,
                                        minMatchCharLength: 1,
                                        keys: [
                                            "TaxCodeDescription"
                                        ]
                                    });
                                }
                            });
                        },

                        descriptionOf(sequence) {
                            const oTaxCode = _.find(this.taxCodes, ["Sequence", sequence]);
                            if (oTaxCode) {
                                return oTaxCode.TaxCodeDescription;
                            }
                            return sequence;
                        },

                        taxCodeOf(sequence) {
                            const oTaxCode = _.find(this.taxCodes, ["Sequence", sequence]);
                            if (oTaxCode) {
                                return oTaxCode.TaxCode;
                            }
                            return sequence;
                        }
                    },

                    verifyingOfficers: [],
                    verifyingOfficersAll: [],
                    insToFinance: [] // CR323
                },
                ecc: {
                    GR_ROLES: [],
                    GV_PAY_DOCNUM: "",
                    GV_FMAS_POSTDT: "",
                    GV_PAY_CLEARDT: "",
                    GV_PERMIT_PAYEE_NM: "",
                    get gvFmasPostdt() {
                        if (!moment(this.GV_FMAS_POSTDT).isValid()) {
                            return "";
                        }
                        return moment(this.GV_FMAS_POSTDT).format("DD.MM.YYYY");
                    },
                    get gvPayCleardt() {
                        if (!moment(this.GV_PAY_CLEARDT).isValid()) {
                            return "";
                        }
                        return moment(this.GV_PAY_CLEARDT).format("DD.MM.YYYY");
                    }
                },
                invDoc: {
                    header: {},
                    lines: [],
                    assignees: [],
                    contWarn: [], //Swami 30.10.2020
                    postGst: [], //CR333
                    coveringOfficer: [], //New array added by Swami 31.03.2021 Covering officer change
                    attachments: [],
                    creditNotes: [],

                    //swami 15.07.2020 LinkedInv
                    linkInvoice: [],
                    linkedInv: [],

                    judgements: [],
                    linkAor: [],
                    linkNa: [],
                    linkPo: {
                        summary: [],
                        po: [],
                        gr: [],
                        grExtra: [],
                        get grAllSelected() {
                            return this.gr.length < 1 ? false : !this.gr.some(oGr => oGr.selcl === "");
                        }
                    },
                    multiplePayees: [],
                    permittedPayees: [],
                    relatedDocuments: [],
                    remarks: "",
                    systemMessages: [],
                    total: {
                        creditNotes: {
                            get preGstAmt() {
                                const sum = _.sumBy(rootStore.appStore.invDoc.creditNotes, "preGstAmt");
                                return rootStore.amountOutputFormat(sum);
                            },

                            get gstAmt() {
                                const sum = _.sumBy(rootStore.appStore.invDoc.creditNotes, "gstAmt");
                                return rootStore.amountOutputFormat(sum);
                            },

                            get postGstAmt() {
                                const sum = _.sumBy(rootStore.appStore.invDoc.creditNotes, "postGstAmt");
                                return rootStore.amountOutputFormat(sum);
                            }
                        },

                        lines: {
                            get preGstAmt() {
                                const sum = _.sumBy(rootStore.appStore.invDoc.lines, "preGstAmt");
                                return rootStore.amountOutputFormat(sum);
                            },

                            get gstAmt() {
                                const sum = _.sumBy(rootStore.appStore.invDoc.lines, "gstAmt");
                                return rootStore.amountOutputFormat(sum);
                            },

                            get postGstAmt() {
                                const sum = _.sumBy(rootStore.appStore.invDoc.lines, "postGstAmt");
                                //swami 12.08.2020 as requested
                                //return rootStore.amountOutputFormat(sum);
                                const sumHead = rootStore.appStore.invDoc.header.postGstAmt;
                                const finalSum = sum === 0 ? sumHead : sum;
                                //return rootStore.amountOutputFormat(sumLine + sumCn);
                                return rootStore.amountOutputFormat(finalSum);
                            }
                        },

                        linkNa: {
                            get preGstAmt() {
                                return rootStore.amountOutputFormat(rootStore.appStore.invDoc.linkNa
                                    .map(na => parseFloat(na.preGstAmt))
                                    .reduce((sum, amount) => {
                                        return sum + amount;
                                    }, 0));
                            }
                        },
                        //  { I-MOD006 Start of changes CHOUDHURIB 

                        linkAOR: {
                            get preGstAmt() {
                                return rootStore.amountOutputFormat(rootStore.appStore.invDoc.linkAor
                                    .map(aor => parseFloat(aor.preGstAmt))
                                    .reduce((sum, amount) => {
                                        return sum + amount;
                                    }, 0));
                            }
                        },
                        // End of Changes CHOUDHURIB I-MOD006 }
                        multiplePayees: {
                            get postGstAmt() {
                                return rootStore.appStore.invDoc.multiplePayees
                                    .map(mp => parseFloat(mp.postGstAmt))
                                    .reduce((sum, amount) => {
                                        return sum + amount;
                                    }, 0);
                            }
                        },

                        netPayment: {
                            get preGstAmt() {
                                const sumCn = _.sumBy(rootStore.appStore.invDoc.creditNotes, "preGstAmt");
                                const sumLine = _.sumBy(rootStore.appStore.invDoc.lines, "preGstAmt");
                                return rootStore.amountOutputFormat(sumLine + sumCn);
                            },

                            get gstAmt() {
                                const sumCn = _.sumBy(rootStore.appStore.invDoc.creditNotes, "gstAmt");
                                const sumLine = _.sumBy(rootStore.appStore.invDoc.lines, "gstAmt");
                                return rootStore.amountOutputFormat(sumLine + sumCn);
                            },

                            get postGstAmt() {
                                const sumCn = _.sumBy(rootStore.appStore.invDoc.creditNotes, "postGstAmt");
                                const sumLine = _.sumBy(rootStore.appStore.invDoc.lines, "postGstAmt");
                                return rootStore.amountOutputFormat(sumLine + sumCn);
                            },

                            get postGstAmtRaw() {
                                const sumCn = _.sumBy(rootStore.appStore.invDoc.creditNotes, "postGstAmt");
                                if (appStore.invDoc.header.invCategory === "PAYR" && appStore.invDoc.header.status ===
                                    "01") {
                                    var sumLine = appStore.invDoc.header.postGstAmt;
                                } else {
                                    sumLine = _.sumBy(rootStore.appStore.invDoc.lines, "postGstAmt");
                                }
                                return sumLine + sumCn;
                            }
                        }
                    },
                    trainingInfo: [],
                    workflowHistory: []
                },
                invoiceStore: rootStore.createInvoiceStore(rootStore),
                search: {
                    trgExists: "N",
                    searchTerm: "",
                    dateFormat: "dd.MM.YYYY",
                    //Removed below declaration by swami on 30/05 to cotrol by master controller
                    /*                    
                    invDateLow: d3MonthsAgo,
                    invDateHigh: dToday,*/
                    invDateLow: null,
                    invDateHigh: null,
                    //till here by swami on 30/05 to cotrol by master controller

                    userId: "ALLUSERS",
                    status: "",
                    purchasingGroup: "",
                    actionRequiredBy: "",
                    requestors: [],
                    addRequestorToken: function(sRequestorId) {
                        if (sRequestorId) {
                            //Added by swami 27/5/20 its keep added when user visit to othe apps from home and visit back to here
                            this.removeRequestorToken(sRequestorId);
                            const oRequestor = mobx.observable({
                                UserID: sRequestorId,
                                get FullName() {
                                    return rootStore.appStore.userStore.fullnameOf(this.UserID);
                                }
                            });
                            this.requestors.push(oRequestor);
                        }
                    },
                    removeRequestorToken: function(sRequestorId) {
                        const tokenToRemove = this.requestors.find(req => req.UserID === sRequestorId);
                        if (tokenToRemove) {
                            this.requestors.remove(tokenToRemove);
                        }
                    }
                },
                statusStore: rootStore.createStatusStore(rootStore),
                view: {
                    vWfFlag: true,   //ITS-115889
                    //{I-CR323
                    insFinVisible: true,
                    insFinVisibleRemark: false,
                    einvSysApr: false,
                    AAReq: true,
                    VOReq: true,
                    //}I-CR323

                    /*                	//Swami 28.09.2020 to hide addtional remark field for cancellation
                                    	allVisible : false,*/

                    //BOI swami  variables on 15.07.2017 Link Invoice
                    submitButtonVisible: true,
                    submitButtonEnable: false,
                    rerouteButtonVisible: true,
                    reqcancelButtonVisible: true,
                    cancelButtonVisible: true,
                    cnLnkInvButtonVisibl: true,
                    txtCNLkInv: "Add Credit Notes",
                    txtSubmit: "Submit", //swami 06.10.2020
                    //addCreditTab: false,
                    addLnkInvTab: false,
                    //EOI swami  variables on 15.07.2017 Link Invoice

                    aaListIsUpdating: false,
                    advancedSearchVisible: false,
                    searchVisible: true,
                    attachmentSectionBusy: true,
                    //cnButtonVisible: true,
                    addCreditTab: false, //swami 21.06.2020
                    emailButtonVisible: false, //swami 17.08.2020
                    //InvItemSectionVisible: false, //swami 18.08.2020
                    editButton: false,
                    frontendUser: "",
                    masterTableBusy: false,
                    mode: "display",
                    naTableMode: "None",
                    processViewBusy: false,
                    procurementDetailsBusy: false,
                    searchIsRunning: false,
                    searchIsRunningforXLS: false, //swami 03.07.2020 for TOPSearch
                    voListIsUpdating: false,
                    wfHistoryBusy: false,
                    wfHistoryIndex: 0,
                    roWidth: "27em", //added by swami on 12/6/2020 defualt width for RO

                    fileLength: 128,
                    defaultextagency: false, //MOD006
                    disablecompcode: true,
                    coveringOfficerTitle: "", //New variable added by Swami 31.03.2021 Covering officer change

                    get approversEditable() {
                        if (appStore.invDoc.header.purchGrp !== "UTY") {
                            return this.roEditMode;
                        }
                        return false;
                    },

                    //CR323
                    get InsToFinHideVisibleSection() {
                        
                        if (appStore.invDoc.header.linkInvoice === "POWO") {
                            return false;
                        } else {
                            return true;
                        }
                    },

                    get attachmentSectionVisible() {
                        return this.roEditMode || appStore.invDoc.attachments.length > 0;
                    },

                    get cnSectionVisible() {
                        return (appStore.invDoc.header.invType !== "CN" && appStore.invDoc.header.invType !==
                                "PI") && //Mod006
                            //!this.cnButtonVisible
                            (appStore.invDoc.creditNotes.length > 0 || this.addCreditTab); //this new control is added by swami on 21.06.2020 as req by Vivien
                    },
                    //Swami 15.07.2020 Link Invoice
                    get lnkInvSectionVisible() {

                        return appStore.invDoc.header.invType === "CN" &&
                            //(appStore.invDoc.linkInvoice.length > 0 || this.addLnkInvTab);
                            //(appStore.invDoc.linkedInv.length > 0 || this.addLnkInvTab);
                            (appStore.invDoc.linkedInv.invoiceReference || this.addLnkInvTab);

                    },

                    get cnTableMode() {
                        return this.roEditMode ? "Delete" : "None";
                    },

                    get displayMode() {
                        return !this.editMode;
                    },

                    get expenseTypeVisible() {
                        // return appStore.invDoc.header.linkInvoice === "POWO" || appStore.invDoc.header.linkInvoice === "AOR";
                        // Now applicable to all types of link
                        return true;
                    },

                    get financeInfoVisible() {
                        const status = parseInt(rootStore.appStore.invDoc.header.status, 10);
                        // Visible if user is FVO/IAO and status is at least 04/Approved
                        const bFvoVisible = rootStore.appStore.userIsFvo && status >= 4 && status < 8;
                        const bIaoVisible = rootStore.appStore.userIsIao && status >= 4 && status < 8;
                        const bIpoVisible = rootStore.appStore.userIsIpo && status >= 4 && status < 8; //CR323
                        // Or if user is FVO and purchasing group is UTY (utility)
                        const bFvoVisibleUty = rootStore.appStore.invDoc.header.purchGrp === "UTY" && (
                            //rootStore.appStore.userIsFvo || rootStore.appStore.userIsIao); CR323
                            rootStore.appStore.userIsFvo || rootStore.appStore.userIsIao || rootStore.appStore
                            .userIsIpo);

                        //added for FND UTY by swami on 05/05 as not in used
                        return bFvoVisible || bIaoVisible || bFvoVisible || bFvoVisibleUty || bIpoVisible; //CR323
                    },

                    //swami 28.08.2020 only for non-BCI
                    get BCIvisible() {
                        if (rootStore.appStore.invDoc.header.invCategory !== "BCI" && rootStore.appStore.invDoc
                            .header.invCategory !== "PAYR") { //MOD006
                            return true;
                        } else {
                            return false;
                        }
                    },

                    get editMode() {
                        // Returns true if invoice is RO editable or FVO editable
                        //return this.roEditMode || this.fvoEditMode || this.iaoEditMode; //swami 28.08.2020/04.09.2020 iao also allowed to edit remark when request cancel //D-CR323
                        return this.roEditMode || this.fvoEditMode || this.iaoEditMode || this.ipoEditMode; //CR323
                    },

                    get docIsForeignCurrency() {
                        return rootStore.appStore.invDoc.header.currency !== "SGD";
                    },

                    get fvoEditMode() {

                        if (rootStore.appStore.invDoc.header.purchGrp === "UTY") {
                            //For UTY invoice, editable if user is FVO and status is Draft
                            // return rootStore.appStore.userIsFvo && rootStore.appStore.invDoc.header.status ===
                            //     "01"; D-CR323

                            //I-CR323
                            return (rootStore.appStore.userIsFvo || rootStore.appStore.userIsIao || rootStore.appStore
                                    .userIsIpo) && rootStore.appStore.invDoc.header.status ===
                                "01";
                        }

                        // Editable if user has FVO role and status of invoice is Approved/04
                        //return rootStore.appStore.userIsFvo && rootStore.appStore.invDoc.header.status === "04"; //D-CR323

                        //CR323
                        return (rootStore.appStore.userIsFvo || rootStore.appStore.userIsIao || rootStore.appStore
                            .userIsIpo) && rootStore.appStore.invDoc.header.status === "04";
                    },

                    //{CR323
                    get ipoEditMode() {
                        if (rootStore.appStore.invDoc.header.purchGrp === "UTY") {
                            //For UTY invoice, editable if user is FVO and status is Draft
                            return rootStore.appStore.userIsIpo && rootStore.appStore.invDoc.header.status ===
                                "01";
                        }
                        // Editable if user has IPO role and status of invoice is Approved/04
                        return rootStore.appStore.userIsIpo && rootStore.appStore.invDoc.header.status === "04";
                    },

                    get fvoiaoipoEditMode() {
                        if (rootStore.appStore.invDoc.header.purchGrp === "UTY") {
                            //For UTY invoice, editable if user is FVO and status is Draft
                            //CR323
                            return (rootStore.appStore.userIsFvo || rootStore.appStore.userIsIao || rootStore.appStore
                                    .userIsIpo) && rootStore.appStore.invDoc.header.status ===
                                "01";
                        }
                        return (rootStore.appStore.userIsFvo || rootStore.appStore.userIsIao || rootStore.appStore
                            .userIsIpo) && rootStore.appStore.invDoc.header.status === "04"; //CR323
                    },
                    //}CR323

                    // Start of changes Bandana 29.09 MOD026A
                    get paymthEditMode() {
                        if (rootStore.appStore.invDoc.header.procByJtc === "2" && rootStore.appStore.invDoc.header
                            .invCategory === "PAYR" && rootStore.appStore.invDoc.header.status === "04" &&
                            rootStore.appStore.invDoc.header.compCode === "JTC9" && rootStore.appStore.invDoc.header
                            .payMethod === "X") {
                            return false;
                        }

                        if (rootStore.appStore.invDoc.header.purchGrp === "UTY") {
                            //For UTY invoice, editable if user is FVO and status is Draft
                            // return rootStore.appStore.userIsFvo && rootStore.appStore.invDoc.header.status ===
                            //     "01"; //D-CR323

                            //I-CR323
                            return (rootStore.appStore.userIsFvo || rootStore.appStore.userIsIao || rootStore.appStore
                                    .userIsIpo) && rootStore.appStore.invDoc.header.status ===
                                "01";
                        }

                        // Editable if user has FVO role and status of invoice is Approved/04
                        // return rootStore.appStore.userIsFvo && rootStore.appStore.invDoc.header.status === "04"; D-CR323
                        return (rootStore.appStore.userIsFvo || rootStore.appStore.userIsIao || rootStore.appStore
                            .userIsIpo) && rootStore.appStore.invDoc.header.status === "04"; //CR323
                    },
                    // End of changes Bandana 29.09 MOD026A

                    //swami 04.09.2020
                    get iaoEditMode() {
                        if (rootStore.appStore.invDoc.header.purchGrp === "UTY") {
                            //For UTY invoice, editable if user is FVO and status is Draft
                            // return rootStore.appStore.userIsFvo && rootStore.appStore.invDoc.header.status ===
                            //     "01"; CR323

                            return (rootStore.appStore.userIsFvo || rootStore.appStore.userIsIao || rootStore.appStore
                                    .userIsIpo) && rootStore.appStore.invDoc.header.status ===
                                "01";
                        }
                        // Editable if user has IAO role and status of invoice is Parked/05
                        //return rootStore.appStore.userIsIao && rootStore.appStore.invDoc.header.status === "05"; //CR323
                        return (rootStore.appStore.userIsFvo || rootStore.appStore.userIsIao || rootStore.appStore
                            .userIsIpo) && rootStore.appStore.invDoc.header.status === "05";
                    },

                    get iconMultiplePayee() {
                        return "";
                        // return rootStore.appStore.invDoc.multiplePayees.length > 0 ? "sap-icon://circle-task-2" : "";
                    },

                    linkEntry: {
                        get aorVisible() {
                            return rootStore.appStore.invDoc.header.linkInvoice === "AOR";
                        },

                        get naVisible() {
                            return rootStore.appStore.invDoc.header.linkInvoice === "NA";
                        },

                        get poVisible() {
                            return rootStore.appStore.invDoc.header.linkInvoice === "POWO";
                        },

                        get index() {
                            switch (rootStore.appStore.invDoc.header.linkInvoice) {
                                case "POWO":
                                    return 0;
                                case "AOR":
                                    return 1;
                                case "NA":
                                    return 2;
                                default:
                                    return 0;
                            }
                        }
                    },

                    get masterTableTitle() {
                        const count = rootStore.appStore.invoiceStore.invoices.length;
                        return count ? "Invoice List (" + count.toString() + ")" : "Invoice List";
                    },

                    get moreInfoMultiplePayeeVisible() {
                        const invDoc = rootStore.appStore.invDoc;
                        const iStatus = parseInt(invDoc.header.status, 10);
                        //Visible if status is at least Parked and multiple payees were entered
                        return iStatus >= 5 && invDoc.multiplePayees.length > 0 && !this.moreInfoPermittedPayeeVisible;
                    },

                    get moreInfoPermittedPayeeVisible() {
                        return !_.isEmpty(rootStore.appStore.invDoc.header.permitPayee);
                    },

                    get offsetButtonVisible() {
                        return this.roEditMode && _.toNumber(rootStore.appStore.invDoc.total.netPayment.postGstAmt) ===
                            0;
                    },

                    get permittedPayeesValueHelp() {
                        return rootStore.appStore.invDoc.permittedPayees.filter(payee => payee.empfk);
                    },

                    relatedContracts: {
                        get assigneeVisible() {
                            try {
                                return rootStore.appStore.invDoc.assignees.length > 0;
                            } catch (e) {
                                return false;
                            }
                        },

                        get judgementVisible() {
                            try {
                                return rootStore.appStore.invDoc.judgements.length > 0;
                            } catch (e) {
                                return false;
                            }
                        },

                        get visible() {
                            return this.assigneeVisible || this.judgementVisible;
                        }
                    },

                    get roDisplayMode() {
                        return !this.roEditMode;
                    },

                    get roEditMode() {
                        // Editable only by RO if status is Draft
                        //  { I-MOD006 Start of changes CHOUDHURIB 
                        if (appStore.invDoc.header.invCategory === "PAYR" && appStore.invDoc.header.status ===
                            "01") {
                            if (appStore.userIsFvo || appStore.userIsIao || appStore.userIsIpo || appStore.userIsRo) { //CR323
                                return appStore.invDoc.header.status === "01" && rootStore.appStore.checkauth !==
                                    "X";
                            }
                        } else {
                            // End of Changes CHOUDHURIB I-MOD006 }
                            if (appStore.invDoc.header.purchGrp !== "UTY") {
                                //return appStore.userIsRo && appStore.invDoc.header.status === "01" && !appStore
                                //    .userIsFvo;
                                //Commented above for ITS--54968 and added below for removing FVO check
                                return appStore.userIsRo && appStore.invDoc.header.status === "01";
                            }
                            //return appStore.invDoc.header.status === "01" && appStore.userIsFvo; D-CR323
                            return appStore.invDoc.header.status === "01" && (appStore.userIsFvo || appStore.userIsIao ||
                                appStore.userIsIpo); //CR323
                        }
                    },

                    //ITS-51894
                    get powoEditMode() {
                        //appStore.invDoc.header.preGstAmt
                        if (appStore.invDoc.header.invType === "CN") {
                            return false;
                        } else {
                            return true;
                        }
                    },
                    //ITS-51894

                    get roEditModeFVO() {
                        // Editable only by RO if status is Draft
                        //  { I-MOD006 Start of changes CHOUDHURIB 
                        return this.roEditMode && rootStore.appStore.checkauthfvo !== "X";
                    },

                    get roTableMode() {
                        return this.roEditMode ? "Delete" : "None";
                    },

                    //{I- Swami ITS-46969 23.04.2021
                    get roTableTrgMode() {
                        
                        return this.roEditMode ? "MultiSelect" : "None";
                    },
                    //}I- Swami ITS-46969 23.04.2021

                    get sumAmountOthers() {
                        return rootStore.amountOutputFormat(rootStore.appStore.invDoc.linkNa
                            .map(na => parseFloat(na.preGstAmt))
                            .reduce((sum, amount) => {
                                return sum + amount;
                            }, 0));
                    },

                    get systemMessagesVisible() {
                        return rootStore.appStore.invDoc.systemMessages.length > 0;
                    },

                    get tableMode() {
                        return this.editMode ? "Delete" : "None";
                    },

                    get textMultiplePayee() {

                        const payeeCount = rootStore.appStore.invDoc.multiplePayees.length;
                        return payeeCount > 0 ? `Multiple Payees (${payeeCount})` : "Multiple Payees";
                    },

                    get textTrainingInfo() {
                        const trainingInfoCount = rootStore.appStore.invDoc.trainingInfo.length;
                        return trainingInfoCount > 0 ? `Training Information (${trainingInfoCount})` :
                            "Training Information";
                    },

                    get uploadEnabled() {
                        //  { I-MOD006 Start of changes CHOUDHURIB 
                        // if (rootStore.appStore.invDoc.header.invCategory === "PAYR") {
                        //     return rootStore.appStore.userIsFvo || rootStore.appStore.userIsRo;
                        // }
                        // End of Changes CHOUDHURIB I-MOD006 }
                        return this.roEditMode;
                    },

                    get wfHistorySelected() {
                        if (rootStore.appStore.invDoc.workflowHistory.length < 1) {
                            return {};
                        }
                        return rootStore.appStore.invDoc.workflowHistory[this.wfHistoryIndex];
                    },

                    //  { I-MOD006 Start of changes CHOUDHURIB 
                    get footerButtonsVisibleUTY() {
                        //return appStore.invDoc.header.purchGrp === "UTY" && appStore.userIsFvo; D-CR323
                        return appStore.invDoc.header.purchGrp === "UTY" && (appStore.userIsFvo || appStore.userIsIao ||
                            appStore.userIsIpo);
                    },

                    get footerButtonsVisible() {
                        //if (appStore.invDoc.header.purchGrp === "UTY" && appStore.userIsFvo) { D-CR323
                        if (appStore.invDoc.header.purchGrp === "UTY" && (appStore.userIsFvo || appStore.userIsIao ||
                                appStore.userIsIpo)) { //CR323
                            return false;
                        } else {
                            return true;
                        }
                    },

                    get footerButtonsVisibleEXIT() {
                        //return appStore.invDoc.header.purchGrp !== "UTY" && appStore.userIsFvo; D-CR323
                        return appStore.invDoc.header.purchGrp !== "UTY" && (appStore.userIsFvo || appStore.userIsIao ||
                            appStore.userIsIpo);
                    },

                    get disableCopy() {
                        //if (appStore.invDoc.header.purchGrp === "UTY" && appStore.userIsFvo === true && D-CR323
                        if (appStore.invDoc.header.purchGrp === "UTY" && (appStore.userIsFvo === true ||
                                appStore.userIsIao === true || appStore.userIsIpo === true) &&

                            appStore.invDoc.header.invType === "INV") {
                            return false;
                        } else {
                            if (appStore.invDoc.header.invId === "" || appStore.invDoc.header.invId ===
                                undefined) {
                                return true;
                            } else {
                                return false;
                            }
                        }
                    },

                    get SubmitButtonVisiblePAYR() {
                        if ((appStore.invDoc.header.purchGrp === "UTY" && appStore.userIsFvo === true) ||
                            (appStore.userIsFvo && appStore.invDoc.header.invType !== "PI") ||
                            //(appStore.userIsIao)) { CR323
                            (appStore.userIsFvo || appStore.userIsIao || appStore.userIsIpo)) {
                            return false;
                        } else {
                            return true;
                        }
                    },

                    get FvoHideVisible() {
                        // if (appStore.userIsFvo && appStore.invDoc.header.invType !== "PI" && appStore.invDoc.header
                        //     .purchGrp !== "UTY") { CR323
                        if ((appStore.userIsFvo || appStore.userIsIao || appStore.userIsIpo) && appStore.invDoc
                            .header.invType !== "PI" && appStore.invDoc.header
                            .purchGrp !== "UTY") {
                            return false;
                        } else {
                            return true;
                        }
                    },

                    get FvoAppHideVisible() {
                        // if (appStore.userIsFvo && appStore.invDoc.header.invType !== "PI" && appStore.invDoc.header
                        //     .invCategory === "PAYR" && appStore.invDoc.header.status === "01" CR323
                        if ((appStore.userIsFvo === true || appStore.userIsIao === true || appStore.userIsIpo ===
                                true) && appStore.invDoc.header.invType !== "PI" && appStore.invDoc.header //CR323
                            .invCategory === "PAYR" && appStore.invDoc.header.status === "01"
                        ) {
                            return false;
                        } else {
                            return true;
                        }
                    },

                    get PAYRPIvisible() {
                        if (appStore.invDoc.header.invCategory === "PAYR" &&
                            appStore.invDoc.header.invType === "PI") {
                            return true;
                        } else {
                            return false;
                        }
                    },

                    get visibleAfterSave() {
                        if (appStore.invDoc.header.invId !== "") {
                            return true;
                        } else {
                            return false;
                        }
                    },

                    get disableAfterSave() {
                        if (appStore.invDoc.header.invId === "" || appStore.invDoc.header.invId === undefined) {
                            return true;
                        } else {
                            return false;
                        }
                    },

                    // get txtNAOTHERS() {
                    //     if (appStore.invDoc.header.invCategory === "PAYR") {
                    //         return "NA";
                    //     } else {
                    //         return "Others";
                    //     }
                    // },

                    get txtTotGST() {
                        if (appStore.invDoc.header.invType === "PI" && appStore.invDoc.header.status === "01") {
                            return "Amount ($)";
                        } else {
                            return "Total";
                        }
                    },

                    get creditNoteVisible() {
                        if (appStore.invDoc.header.invCategory === "PAYR" &&
                            appStore.invDoc.header.invType === "PI") {
                            return false;
                        } else {
                            return true;
                        }
                    },

                    get basicDataPAYR() {
                        if (appStore.invDoc.header.invCategory === "PAYR") {
                            return true;
                        } else {
                            return false;
                        }
                    },

                    get disableDataPAYR() {
                        if (appStore.invDoc.header.invCategory === "PAYR") {
                            return false;
                        } else {
                            return true;
                        }
                    },

                    get dueDatedisplay() {
                        //swami 18.08.2020
                        if (appStore.invDoc.header.invCategory === "PAYR") {
                            if (appStore.invDoc.header.dueDate === "" || appStore.invDoc.header.dueDate ===
                                undefined ||
                                appStore.invDoc.header.dueDate === "0000-00-00") {
                                return false;
                            } else {
                                return true;
                            }
                        } else {
                            return false;
                        }
                        //return moment(this.downloadDate).format("DD.MM.YYYY");
                    },

                    get creditTermdisplay() {
                        //swami 18.08.2020
                        if (appStore.invDoc.header.invCategory === "PAYR") {
                            if (appStore.invDoc.header.creditTerm === "" || appStore.invDoc.header.creditTerm ===
                                undefined || appStore.invDoc.header.invType === "PI") {
                                return false;
                            } else {
                                return true;
                            }
                        } else {
                            return true;
                        }
                        //return moment(this.downloadDate).format("DD.MM.YYYY");
                    },

                    get basicDataINV() {
                        if (appStore.invDoc.header.invCategory !== "PAYR") {
                            return true;
                        } else {
                            return false;
                        }
                    },

                    get headerTitle() {
                        if (appStore.invDoc.header.payreqNum !== "" && appStore.invDoc.header.invRefnum !==
                            undefined) {
                            if (appStore.invDoc.header.invRefdateRx === "Invalid date") {
                                const headertitle = appStore.invDoc.header.invCategoryRx + " " +
                                    appStore.invDoc.header.invRefnum + " ";
                                return headertitle;
                            } else {
                                const headertitle = appStore.invDoc.header.invCategoryRx + " " +
                                    appStore.invDoc.header.invRefnum + " " +
                                    appStore.invDoc.header.invRefdateRx;
                                return headertitle;
                            }
                        }
                    },

                    get disableitemdetails() {
                        return appStore.invDoc.header.invCategory === "PAYR" && appStore.invDoc.header.status ===
                            "01" && appStore.invDoc.header.invType === "PI";
                    },

                    get enableeditGST() {
                        if (appStore.invDoc.header.invType === "PI") {
                            return appStore.invDoc.header.invCategory === "PAYR" && appStore.invDoc.header.status !==
                                "01" && this.editMode;
                        } else {
                            return this.editMode;
                        }
                    },

                    get enabledisplayGST() {
                        if (appStore.invDoc.header.invType === "PI") {
                            return appStore.invDoc.header.invCategory === "PAYR" && appStore.invDoc.header.status !==
                                "01" && !this.editMode;
                        } else {
                            return !this.editMode;
                        }
                    },

                    get disablePOWOCN() {
                        if (appStore.invDoc.header.invCategory === "PAYR" && appStore.invDoc.header.invType ===
                            "CN") {
                            return false;
                        } else {
                            return true;
                        }
                    },

                    // get enabletraininginfo() {
                    // 	if (appStore.invDoc.header.invCategory === "PAYR")
                    // 	{
                    // 		return true;
                    // 	}
                    // 		else{
                    // 			if (appStore.invDoc.header.linkInvoice === "NA")
                    // 			{
                    // 			return true;
                    // 			}else{
                    // 				return false;
                    // 			}
                    // 		}
                    // 	}
                    // get disablecompcode() {
                    //     if (this.flag_proc_jtc === 'X') {
                    //      return false;
                    //     }else {
                    //     return true;
                    //     }
                    // }

                    // End of Changes CHOUDHURIB I-MOD006 }
                },
                userStore: rootStore.createUserStore(rootStore),

                get blankAorEntry() {
                    //Return a blank AOR object
                    const sFields =
                        "accntAssign assetNo banfn building costCenter delInd estate fundCategory fundcat " +
                        "glAccount imkey invId invRefnum itemno land lineNumber mandt preGstAmt realEstate " +
                        "reobjectentity selcl subAssetNo taxCode taxDescr zzcrsid zzpernr";
                    const oAor = sFields.split(" ")
                        .reduce((obj, name) => {
                            obj[name] = (name === "preGstAmt") ? 0 : "";
                            return obj;
                        }, {});
                    return oAor;
                },

                get blankOtherEntry() {
                    //Return a blank NA or Other object
                    return {
                        "mandt": "",
                        "invId": this.invDoc.header.invId,
                        "lineNumber": "",
                        "invRefnum": "",
                        "accntAssign": "",
                        "assetNo": "",
                        "subAssetNo": "",
                        "glAccount": "",
                        "costCenter": "",
                        "estate": "",
                        "land": "",
                        "building": "",
                        "reobjectentity": "",
                        "preGstAmt": "",
                        "taxCode": "",
                        "delInd": "",
                        "taxDescr": "",
                        "zzpernr": "",
                        "zzcrsid": "",
                        "selcl": "",
                        "itemno": "",
                        "realEstate": "",
                        "imkey": ""
                    };
                },

                // get fuseTaxCode() {
                //
                // },

                get masterExportList() {
                    //Return array of objects for use in Export to excel functionality
                    return this.invoiceStore.invoices.map(inv => {
                        let invTransformed = {};
                        _.forOwn(inv, (value, key) => {
                            invTransformed[key] = value;
                        });
                        ["requestorName", "actionRequiredBy", "statusText",
                            "invoiceReferenceDateFormatted",
                            "netAmountFormatted"
                        ].forEach(prop => {
                            invTransformed[prop] = mobx.get(inv, prop);
                        });
                        return invTransformed;
                    });
                },

                get userIsFvo() {
                    // Returns true if user has FVO role
                    return _.findIndex(this.ecc.GR_ROLES, ["low", "PR_IP_FVO"]) > -1;
                },

                get userIsIao() {
                    // Returns true if user has IAO role
                    return _.findIndex(this.ecc.GR_ROLES, ["low", "PR_IP_IAO"]) > -1;
                },

                //CR323
                get userIsIpo() {
                    return _.findIndex(this.ecc.GR_ROLES, ["low", "PR_IP_IPO"]) > -1;
                },

                get userIsRo() {
                    // Returns true if user has requestor role
                    return _.findIndex(this.ecc.GR_ROLES, ["low", "PR_IP_RO"]) > -1;
                },

                // Actions
                addBlankAor: function(oEvent) {
                    //Add new line to invDoc.linkAor array.
                    let aAor = _.cloneDeep(mobx.toJS(this.invDoc.linkAor));
                    //swami 03.07.2020 to fix bug
                    if (oEvent && aAor.length > 0) {
                        aAor = [];
                    }
                    let newAor = this.blankAorEntry;
                    newAor.lineNumber = _.padStart(aAor.length + 1, 5, "0");
                    newAor.itemno = _.padStart((aAor.length + 1) * 10, "0");
                    aAor.push(newAor);
                    this.setLinkAor(aAor);
                },

                addBlankOthers: function(oEvent) {
                    //Add new line to invDoc.linkNa array.
                    let aNa = _.cloneDeep(this.invDoc.linkNa.toJS());
                    //swami 03.07.2020 to fix bug
                    if (oEvent && aNa.length > 0) {
                        aNa = [];
                    }
                    aNa.push({
                        "mandt": "",
                        "invId": this.invDoc.header.invId,
                        "lineNumber": _.padStart(aNa.length + 1, 5, "0"),
                        "invRefnum": "",
                        "accntAssign": "",
                        "assetNo": "",
                        "subAssetNo": "",
                        "glAccount": "",
                        "costCenter": "",
                        "estate": "",
                        "land": "",
                        "building": "",
                        "reobjectentity": "",
                        "preGstAmt": 0,
                        "taxCode": "",
                        "delInd": "",
                        "taxDescr": "",
                        "zzpernr": "",
                        "zzcrsid": "",
                        "selcl": "",
                        "itemno": _.padStart((aNa.length + 1) * 10, 5, "0"),
                        "realEstate": "",
                        "imkey": ""
                    });
                    this.setLinkOthers(aNa);
                },

                //  { I-MOD006 Start of changes CHOUDHURIB 
                addPo_create: function(sPoNumber) {
                    if (!sPoNumber) {
                        return;
                    }
                    return RootStore.doAction({
                        action: "ADDPO",
                        subAction: "ADDPO",
                        actionParameters: {
                            GV_EBELN: sPoNumber
                        }
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            this.updatePoInformation(oAction);
                            //  { I-MOD006 Start of changes CHOUDHURIB 
                            if (appStore.invDoc.header.invCategory === "PAYR") {
                                const GV_FLAG_PROC_JTC = rootStore.getActionField(oAction.responseData,
                                    "GV_FLAG_PROC_JTC");
                                this.flag_proc_jtc = GV_FLAG_PROC_JTC;
                                if (this.flag_proc_jtc === 'X') {
                                    appStore.view.defaultextagency = true;
                                    appStore.view.disablecompcode = false;
                                    const gv_compCode = rootStore.getActionField(oAction.responseData,
                                        "GV_COMP_CODE");
                                    appStore.invDoc.header.compCode = gv_compCode;
                                } else {
                                    appStore.view.defaultextagency = false;
                                    appStore.view.disablecompcode = true;
                                }
                            }
                            // End of Changes CHOUDHURIB I-MOD006 }
                        }
                        const aGrseDetails = rootStore.getActionField(oAction.responseData,
                            "GT_FIO_GRSE_DETAILS") || [];
                        this.invDoc.linkPo.grExtra.replace(aGrseDetails);
                        //{Swami 26.02.2021 Contract warning
                        const aContWarn = rootStore.getActionField(oAction.responseData,
                            "GT_CONT_WARN") || [];
                        this.invDoc.contWarn.replace(aContWarn);
                        this.view.procurementDetailsBusy = false;

                        //{I-ITS-49049 - fix 3 issue related to system message by swami - 04.06.2021
                        //Parse and display system messages: GT_SYSTEM_MSG
                        let aSystemMessages = rootStore.getActionField(oAction.responseData,
                            "GT_SYSTEM_MSG") || [];
                        aSystemMessages = _.uniqBy(aSystemMessages, "description");
                        //Added by swami on 29/04/2020 requested by Vivien to display system message sequence follow same as ECC logic
                        aSystemMessages = _.orderBy(aSystemMessages, "description");
                        this.setSystemMessages(aSystemMessages);
                        //{I-ITS-49049 - fix 3 issue related to system message by swami - 04.06.2021

                        return oAction;
                    });
                },
                // End of Changes CHOUDHURIB I-MOD006 }

                addPo: function(sPoNumber) {

                    //Call backend action “ADDPO” and add the returned PO details to invDoc.linkPo.po, invDoc.linkPo.gr,
                    // invDoc.assignees, invDoc.judgements, and invDoc.systemMessages arrays
                    if (!sPoNumber) {
                        return;
                    }
                    this.view.procurementDetailsBusy = true;
                    //rootStore.doAction({ //{D-ITS-49049 - fix 3 issue related to system message by swami - 04.06.2021
                    return rootStore.doAction({ //{I-ITS-49049 - fix 3 issue related to system message by swami - 04.06.2021

                        action: "ADDPO",
                        subAction: "ADDPO",
                        actionParameters: {
                            GV_EBELN: sPoNumber
                        }
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            this.updatePoInformation(oAction);
                            //  { I-MOD006 Start of changes CHOUDHURIB 26.05
                            if (appStore.invDoc.header.invCategory === "PAYR") {
                                const GV_FLAG_PROC_JTC = rootStore.getActionField(oAction.responseData,
                                    "GV_FLAG_PROC_JTC");
                                this.flag_proc_jtc = GV_FLAG_PROC_JTC;
                                if (this.flag_proc_jtc === 'X') {
                                    appStore.view.defaultextagency = true;
                                    appStore.view.disablecompcode = false;
                                    const gv_compCode = rootStore.getActionField(oAction.responseData,
                                        "GV_COMP_CODE");
                                    appStore.invDoc.header.compCode = gv_compCode;
                                } else {
                                    appStore.view.defaultextagency = false;
                                    appStore.view.disablecompcode = true;
                                }
                            }
                            // End of Changes CHOUDHURIB I-MOD006 }
                        }
                        const aGrseDetails = rootStore.getActionField(oAction.responseData,
                            "GT_FIO_GRSE_DETAILS") || [];
                        this.invDoc.linkPo.grExtra.replace(aGrseDetails);

                        //{Swami 26.02.2021 Contract warning
                        const aContWarn = rootStore.getActionField(oAction.responseData,
                            "GT_CONT_WARN") || [];
                        this.invDoc.contWarn.replace(aContWarn);
                        //}

                        //{I-ITS-49049 - fix 3 issue related to system message by swami - 04.06.2021
                        //Parse and display system messages: GT_SYSTEM_MSG
                        let aSystemMessages = rootStore.getActionField(oAction.responseData,
                            "GT_SYSTEM_MSG") || [];
                        aSystemMessages = _.uniqBy(aSystemMessages, "description");
                        //Added by swami on 29/04/2020 requested by Vivien to display system message sequence follow same as ECC logic
                        aSystemMessages = _.orderBy(aSystemMessages, "description");
                        this.setSystemMessages(aSystemMessages);
                        return oAction;
                        //{I-ITS-49049 - fix 3 issue related to system message by swami - 04.06.2021

                    }).finally(() => this.view.procurementDetailsBusy = false);
                },

                //Swami 31.03.2021 below 2 new method are added for VOSEL and AASEL
                addVOSEL: function(sUser) {
                    
                    return rootStore.doAction({
                        action: "VOSEL",
                        subAction: "VOSEL",
                        actionParameters: {
                            GV_USER: sUser
                        }
                    }).then(oAction => {
                        rootStore.logActionResponse(oAction);
                        const aCoveringOfficer = rootStore.getActionField(oAction.responseData,
                            "GT_FINAL") || [];
                        this.invDoc.coveringOfficer.replace(aCoveringOfficer);
                        return oAction;
                    });
                },
                addAASEL: function(sUser) {
                   return rootStore.doAction({
                        action: "AASEL",
                        subAction: "AASEL",
                        actionParameters: {
                            GV_USER: sUser
                        }
                    }).then(oAction => {
                        rootStore.logActionResponse(oAction);
                        const aCoveringOfficer = rootStore.getActionField(oAction.responseData,
                            "GT_FINAL") || [];
                        this.invDoc.coveringOfficer.replace(aCoveringOfficer);
                        return oAction;
                    });
                },

                callbackGetUpdatedAttachmentList: function() {
                    //Callback function to update the invDoc.attachments array.
                    //Default logic below if no call back attached
                    return this.invDoc.attachments.toJS().map(o => _.omit(o, "__metadata"));
                },

                callbackModelRefresh: function() {
                    //Callback function to refresh the app state model after modification of values to force re-render of XML views
                },

                cancelInvoice: function(mParameters) {
                    //Call backend action “CANCEL” to trigger invoice cancellation
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "CANCEL",
                        subAction: "CANCEL",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                initializeDocument: function() {
                    //Initialize invDoc app state object an relevant/related app state properties
                    mobx.keys(this.invDoc).forEach(key => {
                        switch (key) {
                            case "linkPo":
                                ["summary", "po", "gr", "grExtra"].forEach(k => {
                                    const obxArray = mobx.get(this.invDoc.linkPo, k);
                                    if (obxArray) {
                                        obxArray.clear();
                                    }
                                });
                                break;
                            case "remarks":
                                mobx.set(this.invDoc, key, "");
                                break;
                            case "total":
                                //do nothing
                                break;
                            default:
                                const obx = mobx.get(this.invDoc, key);
                                if (mobx.isObservableObject(obx)) {
                                    mobx.set(this.invDoc, key, {});
                                } else if (mobx.isObservableArray(obx)) {
                                    obx.clear();
                                }
                                break;
                        }
                    });
                    //this.view.cnButtonVisible = true;
                    this.aux.verifyingOfficers.clear();
                    this.aux.verifyingOfficersAll.clear();
                    this.aux.approvingAuthorities.clear();
                    this.aux.approvingAuthoritiesAll.clear();
                },

                //  { I-MOD006 Start of changes CHOUDHURIB

                deleteInvoice: function(mParameters) {
                    //Call backend action “DELETE” to trigger invoice cancellation
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "DELETE_UTY",
                        subAction: "DELETE_UTY",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                loadVendor: function(mParameter) {
                    this.view.ValueHelpVendorViewBusy = true;
                    return RootStore.doAction({
                        action: "~COMMON~INVOICE_DETAILS",
                        subAction: "~INVOICE_DETAILS~VENDOR",
                        actionParameters: {
                            GV_VENDOR_NO: mParameter
                        }
                    }).then(oAction => {
                        const aVendor = RootStore.getActionField(oAction.responseData,
                            "GT_VALID_LIFNR");
                        this.view.ValueHelpVendorViewBusy = false;
                        return aVendor;
                    });

                },

                loadPurchaseGrp: function(mParameter) {
                    return RootStore.doAction({
                        action: "~COMMON~INVOICE_DETAILS",
                        subAction: "~INVOICE_DETAILS~VALID_PURCH_GROUP_VH",
                        actionParameters: {
                            GV_INV_TYPE_UI: appStore.invDoc.header.invType,
                            GT_ROLES: this.masterRoles,
                            GR_CONFIG: this.masterConfig,
                            GV_STATUS: appStore.invDoc.header.status,
                            GV_PURCH_GRP_NEW: appStore.invDoc.header.purchGrp,
                            GV_PI_MODE: rootStore.appStore.pimode,
                            GVTRMODE: mParameter.gvTrmode
                        }
                    }).then(oAction => {
                        const aPurchasingGroups = RootStore.getActionField(oAction.responseData,
                            "GT_VALID_PURCH_GRP");
                        const aPurchGrpTemp = RootStore.getActionField(oAction.responseData,
                            "ZPR_INVOICE-PURCH_GRP");
                        //appStore.invDoc.header.purchGrp = aPurchGrpTemp; //D-ITS-113944:PG group validate on reroute
                        //rootStore.appStore.defaultPurchaseGrp = aPurchasingGroups[0].ekgrp; //D-ITS-113944:PG group validate on reroute
                        const pimode = RootStore.getActionField(oAction.responseData,
                            "GV_PI_MODE");
                        rootStore.appStore.pimode = pimode;
                        return aPurchasingGroups;
                    });

                },

                loadAORUTY: function(mParameter) {
                    return RootStore.doAction({
                        action: "GET_UTILITY_DETAILS",
                        subAction: "GET_UTILITY_DETAILS",
                        actionParameters: {
                            GV_UTIL_NO: ""
                        }
                    }).then(oAction => {
                        if (oAction.responseCode === "OK") {
                            const aAor = rootStore.getActionField(oAction.responseData, "GT_TC_AOR");
                            const aNa = rootStore.getActionField(oAction.responseData, "GT_TC_NA");
                            const apaymeth = rootStore.getActionField(oAction.responseData,
                                "ZPR_INVOICE-PAY_METHOD");
                            appStore.invDoc.header.payMethod = apaymeth;
                            if (aAor) {
                                this.setLinkAor(aAor);
                                appStore.invDoc.header.linkInvoice = "AOR";
                            }
                            if (aNa) {
                                this.setLinkOthers(aNa);
                                appStore.invDoc.header.linkInvoice = "NA";
                            }
                            if (appStore.invDoc.header.invType === "PI") {
                                this.setHeader(rootStore.getActionField(oAction.responseData,
                                    "ZPR_INVOICE") || {});
                            }
                        }
                    });
                },

                loadInvType: function(mParameter) {
                    // mParameter = this.masterRoles;
                    return RootStore.doAction({
                        action: "~COMMON~INVOICE_DETAILS",
                        subAction: "~INVOICE_DETAILS~INVTYPE",
                        actionParameters: {
                            GVTRMODE: mParameter.gvTrmode,
                            GT_ROLES: this.masterRoles
                        }
                    }).then(oAction => {
                        const aloadInvType = RootStore.getActionField(oAction.responseData,
                            "GT_VALID_INVOICE_TYPE");
                        return aloadInvType;
                    });

                },

                loadPaymentRequest: function(mParameters) {
                    this.view.ValueHelpPaymentRequestViewBusy = true;
                    return RootStore.doAction({
                        action: "~COMMON~INVOICE_DETAILS",
                        subAction: "~INVOICE_DETAILS~PAYMENTREQ",
                        actionParameters: {
                            GV_PURCH_GRP_COPY: mParameters.purchGrp,
                            GV_INV_TYPE_COPY: mParameters.invType,
                            GT_ROLES: this.masterRoles
                        }
                    }).then(oAction => {
                        const apaymentrequest = RootStore.getActionField(oAction.responseData,
                            "GT_VALID_INVOICES");
                        this.view.ValueHelpPaymentRequestViewBusy = false;
                        return apaymentrequest;
                    });
                },

                clonePAYR: function(mParameters) {
                    return RootStore.doAction({
                        action: "~COMMON~INVOICE_DETAILS",
                        subAction: "~INVOICE_DETAILS~CLONEPAYR",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            this.invDoc.header.vendorId = rootStore.getActionField(oAction.responseData,
                                "GT_ZPR_INVOICE")[0].vendorId;
                            this.invDoc.header.vendorName = rootStore.getActionField(oAction.responseData,
                                "GT_ZPR_INVOICE")[0].vendorName;
                            this.invDoc.header.vendorNameInt = rootStore.getActionField(oAction.responseData,
                                "GT_ZPR_INVOICE")[0].vendorNameInt;
                            this.invDoc.header.purchGrp = rootStore.getActionField(oAction.responseData,
                                "GT_ZPR_INVOICE")[0].purchGrp;
                            this.invDoc.header.currency = rootStore.getActionField(oAction.responseData,
                                "GT_ZPR_INVOICE")[0].currency;
                            this.invDoc.header.invRefdate = rootStore.getActionField(oAction.responseData,
                                "GT_ZPR_INVOICE")[0].invRefdate;
                            this.invDoc.header.description = rootStore.getActionField(oAction.responseData,
                                "GT_ZPR_INVOICE")[0].description;

                            const aPurchasingGroups = RootStore.getActionField(oAction.responseData,
                                "GT_VALID_PURCH_GRP");
                            //rootStore.appStore.defaultPurchaseGrp = aPurchasingGroups[0].ekgrp; //D-ITS-113944:PG group validate on reroute
                            return aPurchasingGroups;
                        }
                        if (oAction.responseCode === "ERROR") {
                            this.view.processViewBusy = false;
                            return oAction;
                        }
                    });
                },

                loadcompanyCode: function(mParameters) {
                    return RootStore.doAction({
                        action: "~COMMON~INVOICE_DETAILS",
                        subAction: "~INVOICE_DETAILS~COMPANYCODE",
                        actionParameters: {
                            GV_OK_CODE: ""
                        }
                    }).then(oAction => {
                        if (oAction.responseCode === "OK") {
                            const avalidcompanyCode = RootStore.getActionField(oAction.responseData,
                                "GT_VALID_BUKRS");
                            return avalidcompanyCode;

                        }
                    });
                },

                // End of Changes CHOUDHURIB I-MOD006 }

                loadInvoice: function(mParameters) {
                    //CR323
                    this.updateFinList();
                    this.view.txtSubmit = "Submit";
                    appStore.view.txtSubmit = "Submit"; //MOD006
                    rootStore.appStore.checkwf = ""; //MOD006
                    //Call backend action, "LOAD", and update app state with returned data
                    this.view.processViewBusy = true;

                    //BOI Swami 15.07.2020 Link Invoice
                    this.view.addCreditTab = false;
                    this.view.addLnkInvTab = false;
                    //EOI Swami 15.07.2020 Link Invoice

                    this.view.emailButtonVisible = false; //swami 22.08.2020

                    return rootStore.doAction({
                        action: "LOAD",
                        subAction: "LOAD",
                        actionParameters: _.assign({}, mParameters)
                    }, true).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        debugger
                        if (oAction.responseCode === "OK") {
                            // User roles
                            const aRoles = rootStore.getActionField(oAction.responseData, "GR_ROLES") || [];
                            mobx.set(this.ecc, "GR_ROLES", aRoles);
                            console.log("User Roles:", aRoles);
                            //  { I-MOD006 Start of changes CHOUDHURIB 
                            this.masterRoles = aRoles;
                            const aConfig = rootStore.getActionField(oAction.responseData, "GR_CONFIG") || [];
                            this.masterConfig = aConfig;
                            rootStore.appStore.checkauth = rootStore.getActionField(oAction.responseData,
                                "GV_CHCK_AUTH");
                            rootStore.appStore.checkauthfvo = rootStore.getActionField(oAction.responseData,
                                "GV_CHECKAUTHFVO");
                            rootStore.appStore.checkwf = rootStore.getActionField(oAction.responseData,
                                "GV_WF_TEMP");
                            const GV_FLAG_PROC_JTC = rootStore.getActionField(oAction.responseData,
                                "GV_FLAG_PROC_JTC");
                            this.flag_proc_jtc = GV_FLAG_PROC_JTC;
                            if (this.flag_proc_jtc === 'X') {
                                appStore.view.defaultextagency = true;
                                appStore.view.disablecompcode = false;
                                const gv_compCode = rootStore.getActionField(oAction.responseData,
                                    "GV_COMP_CODE");
                                appStore.invDoc.header.compCode = gv_compCode;
                            } else {
                                appStore.view.defaultextagency = false;
                                appStore.view.disablecompcode = true;
                            }
                            // End of Changes CHOUDHURIB I-MOD006 }
                            //Check button subscreen being used
                            const sButtonSubscreen = rootStore.getActionField(oAction.responseData,
                                "GV_BUTTON_SUBSCR") || "";
                            const aScreenTable = rootStore.getActionField(oAction.responseData,
                                "GT_FIO_SCREENS") || [];
                            switch (sButtonSubscreen) {
                                case "9080":
                                    //Requestor
                                    let sButtonGroup = rootStore.getActionField(oAction.responseData,
                                        "BUTTON_GROUP") || "EXT";
                                    /*                                    
									if (sButtonGroup === "CN") {
                                        //Change it to the normal RO buttons, "Submit" will act as ECC "Offset"
                                        sButtonGroup = "10";
                                    }*/
                                    //Swami 31.07.2020 commented above and added below cond to fix linked Inv button issue
                                    if (sButtonGroup === "CNL") { //Swami 06.10.2020
                                        sButtonGroup = "CN";
                                    } else if (sButtonGroup === "CNO") {
                                        sButtonGroup = "CNO";
                                        appStore.view.txtSubmit = "OffSet";
                                    } else if (sButtonGroup === "CN") {
                                        sButtonGroup = "10";
                                    }
                                    mobx.set(this.view, "buttonGroup", {
                                        Group: sButtonGroup,
                                        Type: "Requestor"
                                    });
                                    break;
                                default:
                                    //Non-Requestor (e.g. FVO)
                                    const sFvoButtonGroup = _.chain(aScreenTable).find({
                                        name: sButtonSubscreen
                                    }).get("screenTab.0.group1", "EXT").value();
                                    mobx.set(this.view, "buttonGroup", {
                                        Group: sFvoButtonGroup,
                                        Type: sButtonSubscreen
                                    });
                                    break;
                            }

                            /*							swami commented on 04.08.2020 for new CR
                                                        // Valid expense types for the document
                                                        this.updateExpenseTypesForDoc(rootStore.getActionField(oAction.responseData,
                                                            "GT_FIO_EXPENSE_TYPES"));*/

                            //BOI Swami 03.07.2020 expensive type and sub types from 2 different table instead of single table as requeted by user. commented above
                            this.updateExpTypesForDoc(rootStore.getActionField(oAction.responseData,
                                "GT_FIO_EXP_TYPES"));
                            this.updateSubexpTypesForDoc(rootStore.getActionField(oAction.responseData,
                                "GT_FIO_SUBEXP_TYPES"));
                            //EOI Swami 03.07.2020 expensive type and sub types from 2 different table instead oof single table as requeted by user                                                                
                            
                            // Link Invoice Swami 15.07.2020
                            const aLinkedInv = rootStore.getActionField(oAction.responseData,
                                "GT_FIO_LINKINVOICE") || [];
                            this.setLinkedInv(aLinkedInv);

                            // Invoice Header
                            this.setHeader(rootStore.getActionField(oAction.responseData, "ZPR_INVOICE") || {});
                            // Invoice Lines
                            this.setInvLines(rootStore.getActionField(oAction.responseData,
                                "GT_INV_LINE") || []);
                            
                            //{I-CR323
                            if (this.invDoc.header.instFin) {
                                this.view.insFinVisible = true;
                            } else {
                                this.view.insFinVisible = false;
                            }
                            //}I-CR323

                            // Customer accounting
                            const sCustomerAccountingTaxCode = rootStore.getActionField(oAction.responseData,
                                "GV_CA_TXCD") || "";
                            console.log("Customer Accounting tax code:", sCustomerAccountingTaxCode);
                            mobx.set(this.aux, "customerAccountingTaxCode", sCustomerAccountingTaxCode);
                            // Credit Notes
                            this.setCreditNotes(rootStore.getActionField(oAction.responseData,
                                "GT_FIO_CREDITNOTES") || []);

                            // Link to PO information
                            const aPowo = rootStore.getActionField(oAction.responseData, "GT_TC_POWO") || [];
                            this.setLinkPo(aPowo);

                            const aGrse = rootStore.getActionField(oAction.responseData, "GT_TC_GRSE") || [];
                            this.setLinkGr(aGrse);

                            const aPowoLink = rootStore.getActionField(oAction.responseData,
                                "GT_TC_POWOLINK") || [];
                            this.invDoc.linkPo.summary.replace(aPowoLink);

                            const aAssignee = rootStore.getActionField(oAction.responseData,
                                "GT_ASSIGNEE_1") || [];
                            this.invDoc.assignees.replace(aAssignee);

                            //Swami 30.10.2020 Contract warning
                            const aContWarn = rootStore.getActionField(oAction.responseData,
                                "GT_CONT_WARN") || [];
                            this.invDoc.contWarn.replace(aContWarn);

                            const aJudgement = rootStore.getActionField(oAction.responseData,
                                "GT_JUDGEMENT_1") || [];
                            this.invDoc.judgements.replace(aJudgement);

                            const aGrseDetails = rootStore.getActionField(oAction.responseData,
                                "GT_FIO_GRSE_DETAILS") || [];

                            this.invDoc.linkPo.grExtra.replace(aGrseDetails);

                            //Parse and display system messages: GT_SYSTEM_MSG
                            let aSystemMessages = rootStore.getActionField(oAction.responseData,
                                "GT_SYSTEM_MSG") || [];
                            aSystemMessages = _.uniqBy(aSystemMessages, "description");
                            //Added by swami on 29/04/2020 requested by Vivien to display system message sequence follow same as ECC logic
                            aSystemMessages = _.orderBy(aSystemMessages, "description");

                            this.setSystemMessages(aSystemMessages);

                            // Link to AOR information
                            const aAor = rootStore.getActionField(oAction.responseData, "GT_TC_AOR") || [];

                            this.setLinkAor(aAor);
                            const aAorProj = rootStore.getActionField(oAction.responseData,
                                "GT_AOR_PROJ") || [];
                            this.setEcc("GT_AOR_PROJ", aAorProj);

                            // Link to NA/Others information
                            const aOthers = rootStore.getActionField(oAction.responseData, "GT_TC_NA") || [];
                            this.setLinkOthers(aOthers);

                            // Training information
                            const aTrainingInfoInternal = rootStore.getActionField(oAction.responseData,
                                "GT_UTI_FINAL") || [];
                            mobx.set(this.invDoc, "trainingInfo", aTrainingInfoInternal);

                            // Finance Information
                            ["GV_PAY_DOCNUM", "GV_FMAS_POSTDT", "GV_PAY_CLEARDT",
                                "GV_PERMIT_PAYEE_NM"
                            ]
                            .forEach(sPath => {
                                const sValue = rootStore.getActionField(oAction.responseData,
                                    sPath) || "";
                                this.setEcc(sPath, sValue);
                            });

                            // Multiple Payees
                            const aPayees = rootStore.getActionField(oAction.responseData,
                                "GT_TC_MULTIPAYEE") || [];
                            this.invDoc.multiplePayees.replace(aPayees);

                            // Remarks
                            const aRemarks = rootStore.getActionField(oAction.responseData,
                                "GT_TABLE_LINE2") || [];
                            const sRemarks = aRemarks.reduce((remarks, remLine) => remarks + remLine.line,
                                "") || "";
                            this.invDoc.remarks = sRemarks;

                            // Default link to PO, if blank (for Draft only)
                            if (!this.invDoc.header.linkInvoice && this.invDoc.header.status === "01") {
                                this.invDoc.header.linkInvoice = "POWO";
                            }
                            
                            //CR323
                            if (this.invDoc.header.instFin === "") {
                                this.view.insFinVisibleRemark = false;
                            } else {
                                this.view.insFinVisibleRemark = true;
                            }

                            //swami 17.08.2020
                            if (this.invDoc.header.invCategory === "BCI") {

                                //this.view.InvItemSectionVisible = false;
                                //if (this.invDoc.header.status === "06") { //ITS-58464
                                if ((this.invDoc.header.status === "06" || this.invDoc.header.status ===
                                    "07") 
                                    //{-CR-340 - button enable for finance users only
                                    && ( rootStore.appStore.userIsFvo === true || 
                                         rootStore.appStore.userIsIao === true || 
                                         rootStore.appStore.userIsIpo === true
                                       ) 
                                    )
                                    //}-CR-340 - button enable for finance users only
                                    {
                                    this.view.emailButtonVisible = true;
                                }
                            } else {
                                //this.view.InvItemSectionVisible = true;
                                this.view.emailButtonVisible = false;
                            }
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                offsetInvoice: function(mParameters) {
                    //Call backend action "OFFSET_INVOICE" to trigger offset functionality
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "OFFSET_INVOICE",
                        subAction: "OFFSET_INVOICE",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                parkInvoiceValidate: function(mParameters) {
                    //Call backend action "PARK" to trigger parking validation prior to actual parking of invoice
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "PARK",
                        subAction: "PARK_VALIDATION",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                parkInvoice: function(mParameters) {
                    //Call backend "PARK" action to trigger parking of invoice
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "PARK",
                        subAction: "PARK_ACTION",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                postInvoice: function(mParameters) {
                    //Call backend action "POST" to trigger the posting of invoice to FMAS
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "POST",
                        subAction: "POST_ACTION",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                //  { I-MOD006 Start of changes CHOUDHURIB 
                parkInvoiceValidateUTY: function(mParameters) {
                    //Call backend action "PARK" to trigger parking validation prior to actual parking of invoice
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "PARK_UTY",
                        subAction: "PARK_UTY_VALIDATION",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        const Invid = rootStore.getActionField(oAction.responseData, "GV_INVOICE_NEW");
                        if (appStore.invDoc.header.invCategory === "PAYR") {
                            appStore.invDoc.header.invId = Invid;
                            if (appStore.invDoc.header.invType === "PI") {
                                appStore.invDoc.header.invRefnum = Invid;
                            }
                        }
                        return oAction;
                    });
                },

                parkInvoiceUTY: function(mParameters) {
                    //Call backend "PARK" action to trigger parking of invoice
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "PARK_UTY",
                        subAction: "PARK_UTY_ACTION",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },
                // End of Changes CHOUDHURIB I-MOD006 }

                refreshAttachmentList() {
                    //Retrieve odata AttachmentListSet
                    invMaintainService.retrieveAttachmentList(this.invDoc.header.invId)
                        .then(aAttachments => {
                            this.invDoc.attachments.replace(aAttachments);
                        });
                },

                refreshInvoice() {
                    //Call backend action "REFRESH" and update invDoc.assignees an invDoc.judgements arrays
                    return rootStore.doAction({
                        action: "REFRESH",
                        subAction: "REFRESH",
                        actionParameters: {
                            GV_INVOICE_NUM: rootStore.appStore.invDoc.header.invId,
                            GV_OK_CODE: ""
                        }
                    }, false).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {

                            //{I-ITS-47901 - Auto tick GRSE to fix park issue by Swami 06.06.2021
                            const aGrse = rootStore.getActionField(oAction.responseData, "GT_TC_GRSE") || [];

                            // this.invDoc.linkAor.forEach((aor, aorIndex) => {
                            //               aor.lineNumber = _.padStart(aorIndex + 1, 5, "0");
                            //               aor.itemno = _.padStart((aorIndex + 1) * 10, 5, "0");
                            //           	});
                            
                            //this.setLinkGr(aGrse); D-ITS-65805
                            //{I-ITS-65805
							var sameGRSEFound = false;
                            aGrse.forEach((Index) => {
								if(Index.sel){
									sameGRSEFound = true;
                            	}
                            });
                            if (sameGRSEFound === true){
                        		this.setLinkGr(aGrse);		
                            }
                            //{I-ITS-65805
                            
                            //}I-ITS-47901 - Auto tick GRSE to fix park issue by Swami 06.06.2021

                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                removeAor(index) {

                    //Remove invDoc.linkAor entry specified by index
                    this.invDoc.linkAor.splice(index, 1);
                    this.invDoc.linkAor.forEach((aor, aorIndex) => {
                        aor.lineNumber = _.padStart(aorIndex + 1, 5, "0");
                        aor.itemno = _.padStart((aorIndex + 1) * 10, 5, "0");
                    });

                    //  { I-MOD006 Start of changes CHOUDHURIB 
                    // if (this.oTemp === "") {
                    //     this.invDoc.header.gstAmt = "";
                    //     this.invDoc.header.postGstAmt = "";
                    //     this.invDoc.header.sgdEquiv = "";
                    // }
                    // End of Changes CHOUDHURIB I-MOD006 
                },

                removePo: function(index) {

                    this.invDoc.header.poReason = ""; //swami 29.09.2020 remove PO reason if remove PO
                    this.invDoc.systemMessages = ""; //swami
                    //Call backend action "RMVPO" to remove PO line
                    this.view.procurementDetailsBusy = true;
                    this.invDoc.linkPo.po[index].selcl = "X";
                    rootStore.doAction({
                        action: "RMVPO",
                        subAction: "RMVPO"
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            this.updatePoInformation(oAction);
                        }
                        //  { I-MOD006 Start of changes CHOUDHURIB 
                        if (appStore.invDoc.header.invCategory === "PAYR") {
                            const GV_FLAG_PROC_JTC = rootStore.getActionField(oAction.responseData,
                                "GV_FLAG_PROC_JTC");
                            this.flag_proc_jtc = GV_FLAG_PROC_JTC;
                            if (this.flag_proc_jtc === 'X') {
                                appStore.view.defaultextagency = true;
                                appStore.view.disablecompcode = false;
                                const gv_compCode = rootStore.getActionField(oAction.responseData,
                                    "GV_COMP_CODE");
                                appStore.invDoc.header.compCode = gv_compCode;
                            } else {
                                appStore.view.defaultextagency = false;
                                appStore.view.disablecompcode = true;
                            }
                        }
                        // End of Changes CHOUDHURIB I-MOD006 } 
                        this.view.procurementDetailsBusy = false;
                    }).finally(() => this.view.procurementDetailsBusy = false);
                },

                removeOthers(index) {
                    this.oTemp = ""; //I-MOD006 
                    //Remove invDoc.linkNa specified by index
                    this.invDoc.linkNa.splice(index, 1);
                    this.invDoc.linkNa.forEach((na, naIndex) => {
                        na.lineNumber = _.padStart(naIndex + 1, 5, "0");
                        na.itemno = _.padStart((naIndex + 1) * 10, 5, "0");
                    });
                    //  { I-MOD006 Start of changes CHOUDHURIB 
                    // if (this.oTemp === "") {
                    //     this.invDoc.header.gstAmt = "";
                    //     this.invDoc.header.postGstAmt = "";
                    //     this.invDoc.header.sgdEquiv = "";
                    // }
                    // End of Changes CHOUDHURIB I-MOD006 
                },

                requestCancellationInit: function(mParameters) {
                    //Call backend action "REQ_CANC" to trigger validation prior to proceeding to request cancellation
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "REQ_CANC",
                        subAction: "REQ_CANC_POPUP",
                        actionParameters: _.assign({
                            GV_REQCAN_OK_CODE: ""
                        }, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                requestCancellation: function(mParameters) {
                    //Call backend action "REQ_CAN" to trigger request for cancellation
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "REQ_CANC",
                        subAction: "REQ_CANC_ACTION",
                        actionParameters: _.assign({
                            GV_REQCAN_OK_CODE: "REQCANC"
                        }, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                rerouteInvoice: function(mParameters) {                    
                    //Call backend action "REROUTE" to trigger rerouting of invoice
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "REROUTE",
                        subAction: "REROUTE_ACTION",
                        actionParameters: _.assign({
                            GV_ROUTE_OK_CODE: "REROUTE"
                        }, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");

                            //  { I-MOD006 Start of changes CHOUDHURIB 
                            const Invid = rootStore.getActionField(oAction.responseData,
                                "GV_INVOICE_NEW");
                            if (appStore.invDoc.header.invCategory === "PAYR") {
                                appStore.invDoc.header.invId = Invid;
                                if (appStore.invDoc.header.invType === "PI") {
                                    appStore.invDoc.header.invRefnum = Invid;
                                }
                            }
                            // End of Changes CHOUDHURIB I-MOD006 }
                        }                        
                        //{I-ITS-113944:PG group validate on reroute stop busy indicator and wait
                        else
                        {
                            MessageBox.error(oAction.responseMessage, {
                            onClose: () => {          
                                this.view.processViewBusy = false;                          
                            },
                            styleClass: this.contentDensityClass
                            });
                            this.view.processViewBusy = false;                                
                            return null;                                
                        }
                        //}I-ITS-113944:PG group validate on reroute                        
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                rerouteInvoiceInit: function(mParameters) {
                    debugger
                    //Call backend action "REROUTE" to retrieve values to be used in popup prior to actual rerouting
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "REROUTE",
                        subAction: "REROUTE_POPUP",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        
                        //{I-ITS-115889 Unable to reroute-WF fix - collcet WF cancel flag from table
                        if (rootStore.getActionField(oAction.responseData, "GV_FIO_WF_FLAG") === "C"){
                            this.view.vWfFlag = false;
                        }
                        else {
                            this.view.vWfFlag = true;
                        }
                        //}I-ITS-115889 Unable to reroute-WF fix

                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                resetSearch() {
                    //Reset appState.search properties to their default values
                    this.search.searchTerm = "";
                    this.search.invDateLow = d3MonthsAgo;
                    this.search.invDateHigh = dToday;
                    this.search.userId = this.view.frontendUser;
                    this.search.status = "";
                    this.search.purchasingGroup = "";
                    this.search.actionRequiredBy = "";
                    this.search.requestors.clear();
                    this.search.addRequestorToken(this.view.frontendUser);
                },

                resetSearchFVOIAO() {

                    this.fvo = _.find(this.aux.roles, {
                        Role: "PR_IP_FVO"
                    });

                    this.iao = _.find(this.aux.roles, {
                        Role: "PR_IP_IAO"
                    });
                    //Reset appState.search properties to their default values
                    if (this.fvo || this.iao) {
                        const fnd = "X";
                        if (fnd) {
                            mobx.set(this.search, "status", this.fvo ? "04" : "05");
                        }
                    } else {
                        this.search.status = "";
                    }
                    this.search.searchTerm = "";
                    this.search.invDateLow = "";
                    this.search.invDateHigh = "";
                    this.search.userId = "";
                    mobx.set(this.view, "roWidth", "auto");
                    this.view.advancedSearchVisible = true;
                    this.search.purchasingGroup = "";
                    this.search.actionRequiredBy = "";
                    this.search.requestors.clear();
                    this.search.addRequestorToken();
                },

                reverseInvoice: function(mParameters) {
                    //Call backend action "REVERSE" trigger reversal of invoice posting
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "REVERSE",
                        subAction: "REVERSE_ACTION",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                emailInvoice: function(mParameters) {

                    //Call backend action "REVERSE" trigger reversal of invoice posting
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "EMAIL",
                        subAction: "EMAIL_ACTION",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                //swami new method on 15.08.2020
                emailInvoiceValidate: function(mParameters) {

                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "EMAIL",
                        subAction: "EMAIL_VALIDATION",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });

                    /*                	
                                        //Call backend action "REVERSE" to run validation prior to actual invoice reversal
                                        this.view.processViewBusy = true;
                                        return rootStore.doAction({
                                            action: "EMAIL",
                                            subAction: "EMAIL_VALIDATION",
                                            actionParameters: _.assign({}, mParameters)
                                        }).then(oAction => {
                                            //Check and log error messages
                                            rootStore.logActionResponse(oAction);
                                            if (oAction.responseCode === "OK") {
                                                //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                                            }
                                            this.view.processViewBusy = false;
                                            return oAction;
                                        });*/
                },
                reverseInvoiceValidate: function(mParameters) {
                    //Call backend action "REVERSE" to run validation prior to actual invoice reversal
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "REVERSE",
                        subAction: "REVERSE_VALIDATION",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                routeBackInvoice: function(mParameters) {
                    
                    //Call backend action "ROUTE_BACK" to trigger routing back of invoice
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        //action: "ROUTE_BACK", swami 26.01.2021 fix  routeback issue
                        action: mParameters.GV_OK_CODE,
                        subAction: "ROUTE_BACK_ACTION",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                saveInvoice: function() {
                    //Call backend action "SAVE" to save invoice as draft
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "SAVE",
                        subAction: "SAVE"
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },

                submitInvoice: function(mParameters) {
                    //Call backend action "SUBMIT" to submit invoice for verification or approval
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "SUBMIT",
                        subAction: "SUBMIT",
                        actionParameters: {
                            GV_FIO_POPUP_RES_MULTASSIGN: mParameters.multipleAssigneesOk ? true : false,
                            //  { I-MOD006 Start of changes CHOUDHURIB
                            GV_FIO_POPUP_EXPIRED_CON: mParameters.ExpiredContractOk ? true : false,
                            // End of Changes CHOUDHURIB I-MOD006 }
                            GT_FIO_FUTUREPOREMARKS: [{
                                line: mParameters.futurePoRemark
                            }] || [],
                            GV_FIO_USER_CONFIRMED: mParameters.userConfirmed ? true : false
                        }
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        const Invid = rootStore.getActionField(oAction.responseData, "GV_INVOICE_NEW");
                        if (appStore.invDoc.header.invCategory === "PAYR" &&
                            (appStore.invDoc.header.invId === "" || appStore.invDoc.header.invId ===
                                undefined)) {
                            appStore.invDoc.header.invId = Invid;
                            if (appStore.invDoc.header.invType === "PI") {
                                appStore.invDoc.header.invRefnum = Invid;
                            }
                        }
                        return oAction;
                    });
                },

                searchInvoice: function() {

                    //Call backend action "~COMMON~SEARCH" to execute invoice search
                    // if (!this.search.searchTerm && !this.search.invDateLow && !this.search.invDateHigh && !this.search.status && !this.search.purchasingGroup && !this.search.actionRequiredBy && _.isEmpty(this.search.requestors)) {
                    //     return Promise.resolve(undefined);
                    // }
                    return rootStore.doAction({
                        action: "~COMMON~SEARCH",
                        subAction: "SEARCH",
                        actionParameters: {
                            GS_FIO_SEARCH: {
                                invCategory: "EINV",
                                searchTerm: this.search.searchTerm,
                                invDateLow: _.isNil(this.search.invDateLow) ? undefined : moment(this.search
                                    .invDateLow).format("YYYYMMDD"),
                                invDateHigh: _.isNil(this.search.invDateHigh) ? undefined : moment(this
                                    .search.invDateHigh).format("YYYYMMDD"),
                                status: this.search.status,
                                purchasingGroup: this.search.purchasingGroup,
                                actionRequiredBy: this.search.actionRequiredBy
                            },
                            GT_FIO_SEARCH_REQ: this.search.requestors.map(req => ({
                                requestor: req.UserID
                            }))
                        }
                    }).then(oAction => {

                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }

                        return oAction;
                    });
                },

                setCreditNotes(aCreditNotes) {

                    //Set invDoc.creditNotes array
                    const defaultCreditNote = {
                        get cnDateRx() {
                            return moment(this.cnDate).format("DD.MM.YYYY");
                        },

                        get preGstAmtRx() {
                            return rootStore.amountOutputFormat(this.preGstAmt);
                        },

                        get gstAmtRx() {
                            return rootStore.amountOutputFormat(this.gstAmt);
                        },

                        get postGstAmtRx() {
                            return rootStore.amountOutputFormat(this.postGstAmt);
                        },

                        get sgdEquivRx() {
                            return rootStore.amountOutputFormat(this.sgdEquiv);
                        }
                    };

                    const aCreditNotesObx = aCreditNotes.map(cn => {
                        cn.preGstAmt = _.toNumber(cn.preGstAmt);
                        cn.gstAmt = _.toNumber(cn.gstAmt);
                        cn.postGstAmt = _.toNumber(cn.postGstAmt);
                        let cnObx = mobx.observable(defaultCreditNote);
                        mobx.extendObservable(cnObx, cn);
                        return cnObx;
                    });

                    this.invDoc.creditNotes.replace(aCreditNotesObx);

                    //Swami 06.10.2020
                    if (this.invDoc.total.netPayment.postGstAmt === "0.00") {
                        appStore.hideUnhideCNButtons(this.invDoc.header.invType, "OFFSET");
                    }
                    //

                },

                //Swami 15.07.2020 Link Invoice
                setLinkInvoice(aInvoice) {
                    this.invDoc.linkInvoice.replace(aInvoice);
                },

                setEcc(key, value) {
                    //Set appState.ecc key-value pair
                    mobx.set(this.ecc, key, value);
                },

                setHeader(oHeader) {
                    //Set invDoc.header object representing the invoice header
                    const defaultHeader = {
                        get actualPreGstRx() {
                            return rootStore.amountOutputFormat(this.actualPreGst);
                        },
                        set actualPreGstRx(amount) {
                            mobx.set(this, "actualPreGst", rootStore.numberInputFormat(amount));
                        },

                        get actualPostGstRx() {
                            return rootStore.amountOutputFormat(this.actualPostGst);
                        },
                        set actualPostGstRx(amount) {
                            mobx.set(this, "actualPostGst", rootStore.numberInputFormat(amount));
                            this.actualPreGst = this.actualPostGst - this.gstAmtSgd;
                        },

                        get downloadDateRx() {
                            //swami 18.08.2020

                            //{D-ITS-49703
                            /*return this.downloadDate === " " ? moment(this.created_on).format("DD.MM.YYYY") :
                            	moment(this.downloadDate).format("DD.MM.YYYY");*/
                            //}D-ITS-49703	

                            //{I-ITS-49703	
                            return this.createdOn === " " ? moment(this.downloadDate).format("DD.MM.YYYY") :
                                moment(this.createdOn).format("DD.MM.YYYY");
                            //}I-ITS-49703		

                            //return moment(this.downloadDate).format("DD.MM.YYYY");
                        },

                        //swami 18.08.2020
                        /*                        get preGstAmtRx() {
                                                	//swami 18.08.2020
                                                	return this.invDoc.header.invCategory === "BCI" ? this.PRE_GST_AMT : " ";
                                                	//return moment(this.downloadDate).format("DD.MM.YYYY");
                                                },                        */

                        //to be comment once release new expense type
                        /*                        get expenseTypeRx() {
                                                    return this.expenseType + "@" + this.subexpenseType;
                                                },
                                                set expenseTypeRx(value) {
                                                    if (!value) {
                                                        this.expenseType = "";
                                                        this.subexpenseType = "";
                                                        return;
                                                    }
                                                    const aExpenseType = value.split("@");
                                                    if (aExpenseType.length > 0) {
                                                        this.expenseType = aExpenseType[0];
                                                    }
                                                    if (aExpenseType.length > 1) {
                                                        this.subexpenseType = aExpenseType[1];
                                                    }
                                                },*/

                        //BOI Swami 03.07.2020 expensive type and sub types from 2 different table instead of single table as requeted by user. commented above
                        //Swami 06.10.2020 uncommented
                        get expenseTypeRx() {
                            return this.expenseType;
                            if (!this.expenseType) {
                                //return "GO GREEN";
                            } else {
                                return this.expenseType;
                            }
                        },
                        set expenseTypeRx(value) {
                            if (!value) {
                                this.expenseType = "";
                                return;
                            }
                            const aExpenseType = value.split("@");
                            if (aExpenseType.length > 0) {
                                this.expenseType = aExpenseType[0];
                            }

                        },
                        get subexpenseTypeRx() {
                            return this.subexpenseType;
                        },
                        set subexpenseTypeRx(value) {
                            if (!value) {
                                this.subexpenseType = "";
                                return;
                            }
                            const aSubexpenseType = value.split("@");
                            if (aSubexpenseType.length > 0) {
                                this.subexpenseType = aSubexpenseType[0];
                            }
                        },
                        //EOI Swami 03.07.2020 expensive type and sub types from 2 different table instead oof single table as requeted by user

                        get invCategoryRx() {
                            //Will return either "e-Invoice" or "e-Invoice/Credit Note"
                            const sCategory = rootStore.appStore.aux.invoiceCategory.descriptionOf(this.invCategory);
                            //const sType = this.invType === "CN" ? "Credit Note" : "";
                            //Commented and added by swami on 8/5/2020 as per Vivien request
                            // *  { I-MOD006 Start of changes CHOUDHURIB
                            if (appStore.invDoc.header.invCategory !== "PAYR") {
                                const sType = this.invType === "CN" ? "e-Credit Note" : sCategory;
                                //return sType ? sCategory + "/" + sType : sCategory;
                                //Commented and added by swami on 6/5/2020 as per Vivien request
                                return sType;
                            } else {
                                const sType = sCategory;
                                return sType;
                            }
                            // * End of Changes CHOUDHURIB I-MOD006 }
                        },

                        get invTypeRx() {
                            if (rootStore.appStore.invDoc.header.invCategory === "PAYR") {
                                //Will return either "e-Invoice" or "e-Invoice/Credit Note"
                                const sCategory = rootStore.appStore.aux.invoiceType.descriptionOf(this.invType);
                                return sCategory;
                            }
                        },

                        get dueDateRx() {
                            //swami 18.08.2020
                            return this.dueDate === " " ? moment(this.created_on).format("DD.MM.YYYY") :
                                moment(this.dueDate).format("DD.MM.YYYY");
                            //return moment(this.downloadDate).format("DD.MM.YYYY");
                        },

                        //swami 25.08.2020 BCI shd not show Attention to label
                        get attnTextRx() {

                            if (this.invCategory !== "BCI") {
                                return "Attention To";
                            } else {
                                return "Requestor";
                            }
                        },
                        get invRefdateRx() {
                            return moment(this.invRefdate).format("DD.MM.YYYY");
                        },

                        get exRateRx() {
                            return rootStore.exchangeRateOutputFormat(this.exRate);
                        },

                        set exRateRx(exRate) {
                            mobx.set(this, "exRate", rootStore.numberInputFormat(exRate));
                        },

                        get multiplePayeeButtonVisible() {
                            //swami 26.07.2020 Mutiple Payee button will be enabled for either permit payee or factoring company id are blank

                            return this.permitPayee === "" || this.factorCompId === "";
                        },

                        get nricVisible() {
                            return this.caye === "Y";
                        },

                        get permitPayeeEditable() {

                            //swami commented on 26.07.2020, For FOV, PP will be non editable if multiple payee
                            //return appStore.view.fvoEditMode && appStore.invDoc.multiplePayees.length < 1;
                            //return appStore.view.fvoEditMode &&  //D-CR323
                            return (appStore.view.fvoEditMode || appStore.view.iaoEditMode || appStore.view
                                    .ipoEditMode) &&
                                (appStore.invDoc.multiplePayees.length < 1 && this.caye === "N"
                                    //|| this.factorCompId ===""
                                );
                        },

                        get permitPayeeRxId() {

                            return _.trimStart(this.permitPayee, "0");
                        },

                        get permitPayeeRx() {

                            const payee = _.find(rootStore.appStore.invDoc.permittedPayees, ["empfk", this.permitPayee]);
                            if (payee) {
                                return payee.name;
                            }
                            if (!this.permitPayee) {
                                return "";
                            }
                            return _.trimStart(this.permitPayee, "0");
                        },

                        get preGstAmtRx() {
                            return rootStore.amountOutputFormat(this.preGstAmt);
                        },

                        set preGstAmtRx(amount) {
                            this.preGstAmt = rootStore.numberInputFormat(amount);
                        },

                        get gstAmtRx() {
                            return rootStore.amountOutputFormat(this.gstAmt);
                        },

                        set gstAmtRx(amount) {
                            this.gstAmt = rootStore.numberInputFormat(amount);
                        },

                        get sgdEquivRx() {
                            return rootStore.amountOutputFormat(this.sgdEquiv);
                        },

                        get gstAmtSgdRx() {
                            return rootStore.amountOutputFormat(this.gstAmtSgd);
                        },
                        set gstAmtSgdRx(amount) {
                            mobx.set(this, "gstAmtSgd", rootStore.numberInputFormat(amount));
                            this.actualPreGst = this.actualPostGst - this.gstAmtSgd;
                        },

                        get statusText() {
                            return rootStore.appStore.statusStore.textOf(this.status);
                        },

                        get vendorIdRx() {
                            return _.trimStart(this.vendorId, "0");
                        },
                        //swami 03.08.2020
                        get invoiceReference() {
                            return appStore.invDoc.linkedInv[0].invoiceReference;
                        },
                    };

                    let oHeaderObx = mobx.observable(defaultHeader);
                    mobx.extendObservable(oHeaderObx, oHeader);

                    this.invDoc.header = oHeaderObx;
                },

                setInvLines(aLines) {
                    //Set invDoc.lines array representing the invoice lines
                    const arrObx = aLines.map(line => {
                        let lineObx = mobx.observable({
                            get invLineNoRx() {
                                return _.trimStart(this.invLineNo, "0");
                            },

                            get preGstAmtRx() {
                                return rootStore.amountOutputFormat(this.preGstAmt);
                            },

                            get gstAmtRx() {
                                return rootStore.amountOutputFormat(this.gstAmt);
                            },

                            get postGstAmtRx() {
                                return rootStore.amountOutputFormat(this.postGstAmt);
                            }
                        });
                        mobx.extendObservable(lineObx, line);
                        return lineObx;
                    });

                    this.invDoc.lines.replace(arrObx);
                },

                //swami 01.11.2020 training upload
                setTrainingUpld(aTrg) {

                    //Set invDoc.linkAor array (for invoice linked to AOR)
                    const defaultTrainingInfo = {
                        /*	
                    get zzsedateRx() {
                        return RootStore.dateOutputFormat(this.zzsedate);
                    },
					
                    get zzedateRx() {
                        return RootStore.dateOutputFormat(this.zzedate);
                    },
					*/
                        get zzestcostRx() {
                            return RootStore.amountOutputFormat(this.zzestcost);
                        },

                        get zzactcostRx() {
                            return RootStore.amountOutputFormat(this.zzactcost);
                        },

                        set zzactcostRx(cost) {
                            this.zzactcost = RootStore.numberInputFormat(cost);
                        },

                        get zzsdfRx() {
                            return RootStore.amountOutputFormat(this.zzsdf);
                        },

                        set zzsdfRx(subsidy) {
                            this.zzsdf = RootStore.numberInputFormat(subsidy);
                        },

                        get zzactpenaltyRx() {
                            return RootStore.amountOutputFormat(this.zzactpenalty);
                        },

                        set zzactpenaltyRx(penalty) {
                            this.zzactpenalty = RootStore.numberInputFormat(penalty);
                        },
                        //swami 25.01.2021 course status
                        get zenablestatusRx() {
                            if (this.zzstatus === "Cancelled" || this.zzstatus ===
                                "CANCELLED") {
                                return false;
                            } else {
                                return true;
                            }
                        },
                        get zenablepenaltystatusRx() {
                            if (this.zzstatus === "Cancelled" || this.zzstatus ===
                                "CANCELLED") {
                                return true;
                            } else {
                                return false;
                            }
                        }
                    };

                    this.invDoc.trainingInfo.replace(aTrg.map(oAor => {
                        let oAorObx = mobx.observable(defaultTrainingInfo);
                        mobx.extendObservable(oAorObx, oAor);
                        return oAorObx;
                    }));
                },
                //

                setLinkAor(aAor) {
                    //Swami 19.04.2021 fixed infinite loop
                    //{
                    if (aAor.length === 0) {
                        return;
                    }
                    //}

                    //Set invDoc.linkAor array (for invoice linked to AOR)
                    const appStore = this;
                    const defaultAor = {
                        get editMode() {
                            return appStore.view.editMode && !_.isEmpty(this.banfn);
                        },

                        get accntAssignEditable() {
                            return this.editMode && !this.projRelated;
                        },
                        get accntAssignRx() {
                            return this.accntAssign;
                        },
                        set accntAssignRx(value) {
                            this.accntAssign = value;
                            if (value !== "ASSET") {
                                this.assetCombined = "";
                            }
                            if (!_.startsWith(value, "GL")) {
                                this.glAccount = "";
                            }
                            if (value !== "GLRE") {
                                this.estateRx = "";
                                this.landRx = "";
                                this.buildingRx = "";
                                this.reobjectentityRx = "";
                                this.imkey = "";
                            }
                            if (value !== "GLCC") {
                                this.costCenter = "";
                            }
                        },

                        get assetNoEditable() {
                            return this.editMode && this.accntAssignEditable && this.accntAssign ===
                                "ASSET";
                        },
                        get glAccountEditable() {

                            return this.editMode && this.accntAssignEditable && _.startsWith(this.accntAssign,
                                "GL");
                        },
                        get costCenterEditable() {

                            return this.editMode && this.accntAssignEditable && _.endsWith(this.accntAssign,
                                "CC");
                        },

                        get estateRx() {
                            return this.estate;
                        },
                        set estateRx(value) {
                            this.estate = value;
                            if (!value) {
                                this.realEstate = "";
                                return;
                            }
                            if (value && !this.building && !this.land && !this.reobjectentity) {
                                this.realEstate = value;
                            }
                        },

                        get landRx() {
                            return this.land;
                        },
                        set landRx(value) {
                            this.land = value;
                            if (value && !this.building) {
                                this.realEstate = value;
                            }
                        },

                        get buildingRx() {
                            return this.building;
                        },
                        set buildingRx(value) {
                            this.building = value;
                            if (value) {
                                this.realEstate = value;
                            }
                        },

                        get reobjectentityRx() {
                            return this.reobjectentity;
                        },
                        set reobjectentityRx(value) {
                            this.reobjectentity = value;
                            if (value && !this.land && !this.building) {
                                this.realEstate = value;
                            }
                        },

                        get preGstAmtEditable() {
                            const iStatus = parseInt(appStore.invDoc.header.status);
                            return iStatus < 4 && iStatus > 0 && appStore.view.editMode && !_.isEmpty(this.banfn);
                        },
                        get banfnEditable() {
                            const iStatus = parseInt(appStore.invDoc.header.status);
                            return iStatus < 4 && iStatus > 0 && appStore.view.editMode;
                        },
                        // "taxCode": "P7",
                        get fundCategoryEditable() {
                            return this.editMode && this.projRelated;
                        },
                        get taxDescrEditable() {
                            return this.editMode;
                        },
                        get realEstateEditable() {
                            return this.editMode && this.accntAssignEditable && _.endsWith(this.accntAssign,
                                "RE");
                        },

                        get itemnoFormatted() {
                            return _.trimStart(this.itemno, "0");
                        },

                        get assetCombined() {
                            let combined = _.trimStart(this.assetNo, "0");
                            if (combined === "") {
                                return combined;
                            }
                            if (this.subAssetNo) {
                                let subAssetNoTrimmed = _.trimStart(this.subAssetNo, "0");
                                subAssetNoTrimmed = subAssetNoTrimmed === "" ? "0" : subAssetNoTrimmed;
                                combined = combined + "/" + subAssetNoTrimmed;
                            }
                            return combined;
                        },

                        set assetCombined(value) {
                            if (value === "") {
                                this.assetNo = "";
                                this.subAssetNo = "";
                                return;
                            }
                            let asset = value.split("/");
                            if (asset.length > 0) {
                                this.assetNo = asset[0];
                                this.subAssetNo = asset[1] || "0";
                            }
                        },

                        get glAccountFormatted() {
                            return _.trimStart(this.glAccount, "0");
                        },
                        set glAccountFormatted(value) {
                            this.glAccount = value;
                        },

                        get preGstAmtFormatted() {
                            if (!this.preGstAmt) {
                                return "";
                            }
                            return rootStore.amountOutputFormat(this.preGstAmt);
                        },
                        set preGstAmtFormatted(value) {
                            this.preGstAmt = rootStore.numberInputFormat(value);
                        },

                        get realEstateComputed() {
                            return this.realEstate;
                        },

                        set realEstateComputed(value) {
                            this.realEstate = value;
                        },

                        get banfnRx() {
                            return this.banfn;
                        },
                        set banfnRx(value) {
                            this.banfn = value;
                        },

                        get projRelated() {
                            try {
                                const aorProj = mobx.get(appStore.ecc, "GT_AOR_PROJ");
                                if (aorProj) {
                                    const oAorProj = _.find(aorProj.toJS(), {
                                        aorNo: this.banfn
                                    });
                                    if (oAorProj) {
                                        return oAorProj.projRelExp === "YES";
                                    }
                                }
                            } catch (e) {
                                console.error(e);
                            }
                            return false;
                        },

                        //swami 02.10.2020 added for export/import for AOR
                        get taxDescrEnglish() {
                            return appStore.aux.taxCode.descriptionOf(this.taxDescr);
                        },
                        get taxDescrRx() {
                            return this.taxDescr;
                        },
                        set taxDescrRx(seq) {
                            this.taxDescr = seq;
                            this.taxCode = appStore.aux.taxCode.taxCodeOf(seq);
                        }
                    };

                    /* for testing purpose
					var is_same = (this.invDoc.linkAor.length == aAor.length) && this.invDoc.linkAor.every(function(
                        element, index) {
                        return element === aAor[index];
                    });*/

                    this.invDoc.linkAor.replace(aAor.map(oAor => {
                        let oAorObx = mobx.observable(defaultAor);
                        mobx.extendObservable(oAorObx, oAor);
                        return oAorObx;
                    }));
                },
                //swmai 15.07.2020 Link Invoice
                setLinkedInv(aLinkedInv) {
                    if (aLinkedInv.length > 0) {
                        var cols = {
                            invoiceReference: aLinkedInv[0].creditNoteNo,
                            invoiceId: aLinkedInv[0].creditNoteId
                        };

                    } else {
                        cols = {
                            invoiceReference: "",
                            invoiceId: ""
                        };
                    }
                    this.invDoc.linkedInv.clear();
                    this.invDoc.linkedInv.push(cols);

                    if (this.invDoc.linkedInv[0].invoiceReference) {
                        appStore.view.addLnkInvTab = true;
                    }
                    //this.invDoc.linkedInv.replace(cols);
                },

                setLinkGr(aGr) {

                    //Set invDoc.linkPo.gr array (for invoice linked to POWO)
                    const aGrObx = aGr.map(oGr => {
                        let oGrObx = mobx.observable({
                            get dmbtrRx() {
                                return rootStore.amountOutputFormat(this.dmbtr);
                            },

                            get ebelpRx() {
                                return _.trimStart(this.ebelp, "0");
                            },

                            get erfmgRx() {
                                return rootStore.quantityOutputFormat(this.erfmg);
                            }
                        });
                        mobx.extendObservable(oGrObx, oGr);
                        return oGrObx;
                    });
                    this.invDoc.linkPo.gr.replace(aGrObx);
                },

                setLinkOthers: function(aOthers) {
                	
                    //Set invDoc.linkNa array (for invoice linked to Others, previously referred to as NA)
                    const appStore = this;
                    const defaultOthers = {
                        get lineNumberRx() {
                            return _.trimStart(this.lineNumber, "0");
                        },

                        get accntAssignRx() {
                            return appStore.aux.accountAssignment.descriptionOf(this.accntAssign);
                        },

                        get assetCombined() {
                            let combined = _.trimStart(this.assetNo, "0");
                            if (combined === "") {
                                return combined;
                            }
                            if (this.subAssetNo) {
                                let subAssetNoTrimmed = _.trimStart(this.subAssetNo, "0");
                                subAssetNoTrimmed = subAssetNoTrimmed === "" ? "0" : subAssetNoTrimmed;
                                combined = combined + "/" + subAssetNoTrimmed;
                            }
                            return combined;
                        },

                        set assetCombined(value) {
                            if (value === "") {
                                this.assetNo = "";
                                this.subAssetNo = "";
                                return;
                            }
                            let asset = value.split("/");
                            if (asset.length > 0) {
                                this.assetNo = asset[0];
                                this.subAssetNo = asset[1] || "0";
                            }
                        },

                        get glAccountRx() {
                            return _.trimStart(this.glAccount, "0");
                        },
                        set glAccountRx(value) {
                            this.glAccount = value;
                        },

                        get estateRx() {
                            return this.estate;
                        },
                        set estateRx(value) {
                            this.estate = value;
                            if (!value) {
                                this.realEstate = "";
                                return;
                            }
                            if (value && !this.building && !this.land && !this.reobjectentity) {
                                this.realEstate = value;
                            }
                        },

                        get landRx() {
                            return this.land;
                        },
                        set landRx(value) {
                            this.land = value;
                            if (value && !this.building) {
                                this.realEstate = value;
                            }
                        },

                        get buildingRx() {
                            return this.building;
                        },
                        set buildingRx(value) {
                            this.building = value;
                            if (value) {
                                this.realEstate = value;
                            }
                        },

                        get reobjectentityRx() {
                            return this.reobjectentity;
                        },
                        set reobjectentityRx(value) {
                            this.reobjectentity = value;
                            if (value && !this.land && !this.building) {
                                this.realEstate = value;
                            }
                        },

                        get preGstAmtFormatted() {
                            if (!this.preGstAmt) {
                                return "";
                            }
                            return rootStore.amountOutputFormat(this.preGstAmt);
                        },
                        set preGstAmtFormatted(value) {
                            this.preGstAmt = rootStore.numberInputFormat(value);
                        },

                        get taxDescrEnglish() {
                            return appStore.aux.taxCode.descriptionOf(this.taxDescr);
                        },
                        get taxDescrRx() {
                            return this.taxDescr;
                        },
                        set taxDescrRx(seq) {
                            this.taxDescr = seq;
                            this.taxCode = appStore.aux.taxCode.taxCodeOf(seq);
                        },

                        get editMode() {
                            return appStore.view.editMode;
                        },
                        get assetNoEditable() {
                            return this.editMode && this.accntAssign === "ASSET";
                        },
                        get glAccountEditable() {
                            return this.editMode && _.startsWith(this.accntAssign, "GL");
                        },
                        get costCenterEditable() {
                            return this.editMode && _.endsWith(this.accntAssign, "CC");
                        },
                        get realEstateEditable() {
                            return this.editMode && _.endsWith(this.accntAssign, "RE");
                        }
                    };

                    const aOtherObx = aOthers.map((other, index) => {
                        let otherObx = mobx.observable(defaultOthers);
                        other.lineNumber = _.padStart(index + 1, 5, "0");
                        other.itemno = _.padStart((index + 1) * 10, 5, "0");
                        mobx.extendObservable(otherObx, other);
                        return otherObx;
                    });
                    
                    this.invDoc.linkNa.replace(aOtherObx);
                },

                setLinkPo: function(aPo) {
                    const aPoObx = aPo.map(po => {
                        let poObx = mobx.observable({
                            get ebelpRx() {
                                return _.trimStart(this.ebelp, "0");
                            },

                            get mengeRx() {
                                return rootStore.quantityOutputFormat(this.menge);
                            },

                            get netwrRx() {
                                return rootStore.amountOutputFormat(this.netwr);
                            },
                            //swami 10.08.2020 after upgrade
                            get poDateRx() {
                                return moment(this.bedat).format("DD.MM.YYYY");
                            }
                        });
                        mobx.extendObservable(poObx, po);
                        return poObx;
                    });
                    this.invDoc.linkPo.po.replace(aPoObx);
                },

                setSystemMessages(aSystemMessages) {
                    
                    //Set invDoc.systemMessages array
                    const aSysteMessagesObx = aSystemMessages.map(sm => {
                        /*const screenLength = 141;*/
                        let smObx = mobx.observable({
                            get icon() {

                                    switch (this.type) {
                                        case 'E':
                                            return "sap-icon://message-error";
                                        case 'W':
                                            return "sap-icon://message-warning";
                                        default:
                                            return "sap-icon://message-information";
                                    }
                                }
                                //{I-ITS-48390  | Wrapping property is added forsystem message title ui v1.67.00 revereted back on 31.05.2021
                                /*get description2() {
                                	
                                	if(this.description.length > screenLength){
                                		return this.description.substring(0,screenLength);
                                	}else{
                                		return this.description;
                                	}
                                },
                                get description3() {
                                	if(this.description.length > screenLength){
                                		return this.description.substring(screenLength);
                                	}else{
                                		return "";
                                	}
                                }*/
                                //}I-ITS-48390  | Wrapping property is added forsystem message title ui v1.67.00 revereted back on 31.05.2021
                        });

                        mobx.extendObservable(smObx, sm);
                        return smObx;
                    });
                    this.invDoc.systemMessages.replace(aSysteMessagesObx);
                    this.invDoc.systemMessages = aSysteMessagesObx; //MOD006 27.04.2021
                },

                toggleAdvancedSearch: function() {
                    //Toggle visibility of advanced search filter
                    this.view.advancedSearchVisible = !this.view.advancedSearchVisible;
                },

                //added by swmai on 10/9/2020
                toggleSearch: function() {
                    this.view.searchVisible = !this.view.searchVisible;
                },

                updateAorLine: function() {
                    //Call backend action "ADDAORLINE" to update invDoc.linkAor with computed values from backend
                    this.view.procurementDetailsBusy = true;
                    rootStore.doAction({
                        action: "ADDAORLINE",
                        subAction: "ADDAORLINE"
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            const aAorProj = rootStore.getActionField(oAction.responseData,
                                "GT_AOR_PROJ");
                            mobx.set(this.ecc, "GT_AOR_PROJ", aAorProj);
                            console.log("GT_AOR_PROJ: ", aAorProj);
                            const aAor = rootStore.getActionField(oAction.responseData, "GT_TC_AOR");

                            this.setLinkAor(aAor);
                            console.log("GT_TC_AOR: ", aAor);

                            /*                            Swami commented on 04.08.2020 for new CR
                                                        // Valid expense types for the document
                                                        this.updateExpenseTypesForDoc(rootStore.getActionField(oAction.responseData,
                                                            "GT_FIO_EXPENSE_TYPES"));*/

                            //BOI Swami 03.07.2020 expensive type and sub types from 2 different table instead of single table as requeted by user. commented above
                            this.updateExpTypesForDoc(rootStore.getActionField(oAction.responseData,
                                "GT_FIO_EXP_TYPES"));
                            this.updateSubexpTypesForDoc(rootStore.getActionField(oAction.responseData,
                                "GT_FIO_SUBEXP_TYPES"));

                            this.updateExpTypesForDocDefault(rootStore.getActionField(oAction.responseData,
                                "GT_FIO_EXP_TYPES_DEFAULT"));
                            this.updateSubExpTypesForDocDefault(rootStore.getActionField(oAction.responseData,
                                "GT_FIO_SUBEXP_TYPES_DEFAULT"));
                            //EOI Swami 03.07.2020 expensive type and sub types from 2 different table instead oof single table as requeted by user   
                            //  { I-MOD006 Start of changes CHOUDHURIB 
                            if (appStore.invDoc.header.invCategory === "PAYR") {
                                const GV_FLAG_PROC_JTC = rootStore.getActionField(oAction.responseData,
                                    "GV_FLAG_PROC_JTC");
                                this.flag_proc_jtc = GV_FLAG_PROC_JTC;
                                if (this.flag_proc_jtc === 'X') {
                                    appStore.view.defaultextagency = true;
                                    appStore.view.disablecompcode = false;
                                    const gv_compCode = rootStore.getActionField(oAction.responseData,
                                        "GV_COMP_CODE");
                                    appStore.invDoc.header.compCode = gv_compCode;
                                } else {
                                    appStore.view.defaultextagency = false;
                                    appStore.view.disablecompcode = true;
                                }
                            }
                            // End of Changes CHOUDHURIB I-MOD006 }
                        } else {
                            
                            const aAor = rootStore.getActionField(oAction.responseData, "GT_TC_AOR");
                            this.setLinkAor(aAor);
                            //{I- Swami ITS-47046 23.04.2021
                            const errorMessage = oAction.responseMessage;
                            MessageBox.error(errorMessage, {
                                styleClass: this.contentDensityClass
                            });
                            return false;
                            /* const errorMessage = "Select a valid expense type and subexpenseType1.";
                             oMessageManager.addMessages(new Message({
                                 type: MessageType.Error,
                                 message: errorMessage
                             }));
                             MessageBox.error(errorMessage, {
                                 styleClass: this.contentDensityClass
                             });
                             return false;*/
                        }
                    }).finally(() => this.view.procurementDetailsBusy = false);
                },

                //new method by swami on 23.07.2020
                updateLinkedInv: function() {
                    
                    this.view.procurementDetailsBusy = true;
                    rootStore.doAction({
                        action: "UPDINVID",
                        subAction: "UPDINVID"
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            const aInv = rootStore.getActionField(oAction.responseData,
                                "GT_TC_LINK_INVOICE");
                            this.setLinkedInv(aInv);

                        } else {
                            
                            const errorMessage = oAction.responseMessage;
                            MessageBox.error(errorMessage, {
                                styleClass: this.contentDensityClass
                            });

                            return false;
                            /* const errorMessage = "Select a valid expense type and subexpenseType1.";
                             oMessageManager.addMessages(new Message({
                                 type: MessageType.Error,
                                 message: errorMessage
                             }));
                             MessageBox.error(errorMessage, {
                                 styleClass: this.contentDensityClass
                             });
                             return false;*/
                        }
                    }).finally(() => this.view.procurementDetailsBusy = false);
                },

                hideUnhideCNButtons: function(invValue, sStatus) {

                    if (invValue === "INV" && sStatus === "OFFSET") {
                        appStore.view.txtSubmit = "OffSet";
                        appStore.view.submitButtonVisible = true;
                        appStore.view.rerouteButtonVisible = false;
                        appStore.view.reqcancelButtonVisible = false;
                    } else {
                        appStore.view.txtSubmit = "Submit";

                        if (invValue && (sStatus === "01" || sStatus === "08")) {
                            appStore.view.submitButtonVisible = false;
                            appStore.view.rerouteButtonVisible = false;
                            appStore.view.reqcancelButtonVisible = false;
                            if (appStore.invDoc.header.invCategory === "PAYR") {
                                appStore.view.cancelButtonVisible = false;
                            }

                        } else {
                            if (sStatus === "02" || sStatus === "03") {
                                //
                            } else {
                                appStore.view.submitButtonVisible = true;
                                appStore.view.rerouteButtonVisible = true;
                                appStore.view.reqcancelButtonVisible = true;
                            }
                        }
                    }
                },

                /* hideUnhideCNButtons2: function(oController) {
                     if (this.userIsFvo || this.userIsIao || oController.invDoc.header.status !== "01") {
                         return;
                     } else {
                         if (this.invDoc.header.linkInvoiceId) {
                             appStore.view.submitButtonVisible = false;
                             appStore.view.rerouteButtonVisible = false;
                             appStore.view.reqcancelButtonVisible = false;
                         } else {
                             appStore.view.submitButtonVisible = true;
                             appStore.view.rerouteButtonVisible = true;
                             appStore.view.reqcancelButtonVisible = true;
                         }
                     }
                 },*/

                updateLinkNaWithTraining: function() {

                    //Call backend action "UTAC" to update invDoc.linkNa with computed values based on training info
                    this.view.procurementDetailsBusy = true;
                    rootStore.doAction({
                        action: "UTAC",
                        subAction: "APPLY_UTI",
                        actionParameters: {
                            GV_TR_MODE: "E"
                        }
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            // const aOthers = rootStore.getActionField(oAction.responseData, "GT_TC_NA");
                            // this.setLinkOthers(aOthers);
                            // console.log("GT_TC_NA: ", aOthers);
                            if (appStore.invDoc.header.linkInvoice === "NA") {
                                const aOthers = rootStore.getActionField(oAction.responseData,
                                    "GT_TC_NA");
                                this.setLinkOthers(aOthers);
                                console.log("GT_TC_NA: ", aOthers);
                            }

                            if (appStore.invDoc.header.linkInvoice === "AOR") {
                                const aAOR = rootStore.getActionField(oAction.responseData, "GT_TC_AOR");
                                this.setLinkAor(aAOR);
                            }
                        }
                    }).finally(() => this.view.procurementDetailsBusy = false);
                },

                //Swami 19.04.2021 TRGINFO button enable for POWO and AOR
                updateLinkAorWithTraining: function() {
                    
                    //Call backend action "UTAC" to update invDoc.linkNa with computed values based on training info
                    this.view.procurementDetailsBusy = true;
                    rootStore.doAction({
                        action: "UTAC",
                        subAction: "APPLY_UTI",
                        actionParameters: {
                            GV_TR_MODE: "E"
                        }
                    }).then(oAction => {
                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            const aAor = rootStore.getActionField(oAction.responseData, "GT_TC_AOR");
                            this.setLinkAor(aAor);
                            console.log("GT_TC_AOR: ", aAor);
                        }
                    }).finally(() => this.view.procurementDetailsBusy = false);
                },
                updateLinkPowoWithTraining: function() {
                    this.view.procurementDetailsBusy = false;
                },

                updatePoInformation: function(oAction) {
                    //Update invDoc.linkPo and related data with data returned from backend
                    if (oAction.responseCode !== "OK") {
                        return;
                    }

                    const aPowo = rootStore.getActionField(oAction.responseData, "GT_TC_POWO");
                    this.setLinkPo(aPowo);

                    const aGrse = rootStore.getActionField(oAction.responseData, "GT_TC_GRSE");
                    this.setLinkGr(aGrse);

                    const aAssignee = rootStore.getActionField(oAction.responseData, "GT_ASSIGNEE_1") || [];
                    this.invDoc.assignees.replace(aAssignee);

                    const aJudgement = rootStore.getActionField(oAction.responseData, "GT_JUDGEMENT_1") || [];
                    this.invDoc.judgements.replace(aJudgement);

                    const aSystemMessages = rootStore.getActionField(oAction.responseData, "GT_SYSTEM_MSG");
                    this.setSystemMessages(aSystemMessages);

                    /*                    Swami commented on 04.08.2020 for new CR
                                        // Valid expense types for the document
                                        this.updateExpenseTypesForDoc(rootStore.getActionField(oAction.responseData,
                                            "GT_FIO_EXPENSE_TYPES"));*/

                    //BOI Swami 03.07.2020 expensive type and sub types from 2 different table instead of single table as requeted by user. commented above
                    this.updateExpTypesForDoc(rootStore.getActionField(oAction.responseData,
                        "GT_FIO_EXP_TYPES"));
                    this.updateSubexpTypesForDoc(rootStore.getActionField(oAction.responseData,
                        "GT_FIO_SUBEXP_TYPES"));
                    this.updateExpTypesForDocDefault(rootStore.getActionField(oAction.responseData,
                        "GT_FIO_EXP_TYPES_DEFAULT"));
                    this.updateSubExpTypesForDocDefault(rootStore.getActionField(oAction.responseData,
                        "GT_FIO_SUBEXP_TYPES_DEFAULT"));
                    //EOI Swami 03.07.2020 expensive type and sub types from 2 different table instead oof single table as requeted by user                        
                },

                updateApproversList: function() {
                    debugger
                    //Call backend action "GETAALIST" to update approvers list based on backend computation of approval
                    this.view.aaListIsUpdating = true;
                    this.view.voListIsUpdating = true;
                    //  { I-MOD006 Start of changes CHOUDHURIB 
                    if (appStore.invDoc.header.invCategory === "PAYR") {
                        this.view.processViewBusy = true;
                        // this.trmode= "E";
                        if (appStore.invDoc.header.purchGrp === "" || appStore.invDoc.header.purchGrp ===
                            undefined) {
                            appStore.invDoc.header.purchGrp = rootStore.appStore.defaultPurchaseGrp;
                        }
                    }
                    // End of Changes CHOUDHURIB I-MOD006 }
                    rootStore.doAction({
                        action: "GETAALIST",
                        subAction: "GETAALIST",
                        //  { I-MOD006 Start of changes CHOUDHURIB 
                        actionParameters: {
                            GV_PURCH_GRP_DEFAULT: appStore.invDoc.header.purchGrp,
                            GV_INV_CAT: appStore.invDoc.header.invCategory,
                            // GV_TR_MODE: this.trmode
                        }
                        // End of Changes CHOUDHURIB I-MOD006 }
                    }).then(oAction => {
                        //Check for error messages
                        rootStore.logActionResponse(oAction);
                        sap.ui.core.BusyIndicator.hide(); //CR333
                        if (oAction.responseCode === "OK") {
                            //  { I-MOD006 Start of changes CHOUDHURIB 
                            if (appStore.invDoc.header.invCategory === "PAYR") {
                                if (appStore.invDoc.header.invType === "PI") {
                                    this.setHeader(rootStore.getActionField(oAction.responseData,
                                        "ZPR_INVOICE") || {});
                                }
                            }
                            // End of Changes CHOUDHURIB I-MOD006 }
                            //Parse response and extract list of approvers
                            const aApprovers = rootStore.getActionField(oAction.responseData,
                                "GT_AA_VRM");
                            console.log("GT_AA_VRM: ", aApprovers);
                            const aApprovingAuthorities = aApprovers.map(oApprover => {
                                return {
                                    AAUserID: oApprover.key,
                                    AAFullName: oApprover.text
                                };
                            });
                            // mobx.set(rootStore.appStore.aux, "approvingAuthorities", _.reject(aApprovingAuthorities, {"AAUserID": rootStore.appStore.invDoc.header.verifyOfcr}));
                            this.aux.approvingAuthoritiesAll.replace(aApprovingAuthorities);
                            this.aux.approvingAuthorities.replace(_.reject(aApprovingAuthorities, {
                                "AAUserID": rootStore.appStore.invDoc.header.verifyOfcr
                            }));

                            const oApprover = _.find(aApprovingAuthorities, {
                                AAUserID: this.invDoc.header.approveAuth
                            });
                            if (this.view.roEditMode && !oApprover) {
                                //TODO: revisit this logic
                                mobx.set(this.invDoc.header, "approveAuth", "");
                            }
                            const aVO = rootStore.getActionField(oAction.responseData, "GT_FIO_VO_VRM");
                            console.log("GT_FIO_VO_VRM: ", aVO);
                            const aVerifyingOfficers = aVO.map(oVO => {
                                return {
                                    VOUserID: oVO.key,
                                    VOFullName: oVO.text
                                };
                            });
                            mobx.set(this.aux, "verifyingOfficers", aVerifyingOfficers);
                            mobx.set(this.aux, "verifyingOfficersAll", _.cloneDeep(aVerifyingOfficers));
                        }
                    }).finally(() => {
                        this.view.aaListIsUpdating = false;
                        this.view.voListIsUpdating = false;
                        //  { I-MOD006 Start of changes CHOUDHURIB 
                        if (appStore.invDoc.header.invCategory === "PAYR") {
                            this.view.processViewBusy = false;
                        }
                        // End of Changes CHOUDHURIB I-MOD006 }
                    });

                    //CR323
                    this.updateFinList();
                },

                //CR323
                updateFinList: function() {
                    
                    //{CR323 
                    if (this.invDoc.header.linkInvoice !== "POWO") {
                        //this.view.insFinVisible = true; not working during loading and change to powo
                        this.sethideInsToFinRemark();
                        rootStore.doAction({
                            action: "GETINSTOFINLIST",
                            subAction: "GETINSTOFINLIST",
                            actionParameters: {
                                GV_PURCH_GRP_DEFAULT: appStore.invDoc.header.purchGrp,
                                GV_INV_CAT: appStore.invDoc.header.invCategory
                            }
                        }).then(oAction => {
                            //Check for error messages
                            rootStore.logActionResponse(oAction);
                            if (oAction.responseCode === "OK") {
                                const aInstoFin = rootStore.getActionField(oAction.responseData,
                                    "GT_INSTOFIN");
                                this.aux.insToFinance = aInstoFin;

                                //CR333
								if (oAction.responseMessage) {     
                                    MessageBox.warning(oAction.responseMessage, {
                                   styleClass: this.contentDensityClass
                               });
                               }
                               //CR333                                                                
                            }
                        }).finally(() => {
                            this.view.processViewBusy = false;
                        });
                    }
                },

                //BOI Swami 03.07.2020 expensive type and sub types from 2 different table instead of single table as requeted by user. commented above
                updateExpTypesForDoc: function(aExpTypesInput) {
                    // Update appState.aux.expenseTypesForDocument with valid expense types for the invoice
                    const aExpTypes = aExpTypesInput.map(oExpense => {
                        return {
                            expenseType: oExpense.expenseType,
                            key: oExpense.expenseType
                        };
                    });
                    this.aux.expTypesForDocument.replace(aExpTypes);
                    const header = this.invDoc.header;
                    if (aExpTypes.length > 0 && !_.find(aExpTypes, {
                            expenseType: header.expenseType
                        })) {
                        // Comment out to remove default, user must select entry
                        // header.expenseType = aExpenseTypes[0].expenseType;
                        // header.subexpenseType = aExpenseTypes[0].subExpenseType;
                    }
                },
                updateExpTypesForDocDefault: function(aExpTypesInput) {

                    // Update appState.aux.expenseTypesForDocument with valid expense types for the invoice
                    if (aExpTypesInput.length > 0) {
                        const aExpTypes = aExpTypesInput.map(oExpense => {
                            return {
                                expenseType: oExpense.expenseType,
                                key: oExpense.expenseType
                            };
                        });
                        if (!this.invDoc.header.expenseType) { //23.11.2020 swami default only if  blank
                            this.invDoc.header.expenseType = aExpTypes[0].expenseType;
                        }
                    }
                },
                updateSubExpTypesForDocDefault: function(aSubExpTypesInput) {
                    // Update appState.aux.expenseTypesForDocument with valid expense types for the invoice
                    if (aSubExpTypesInput.length > 0) {
                        const aSubexpTypes = aSubExpTypesInput.map(oExpense => {
                            return {
                                subexpenseType: oExpense.subexpenseType,
                                key: oExpense.subexpenseType
                            };
                        });
                        if (!this.invDoc.header.subexpenseType) { //23.11.2020 swami default only if  blank
                            this.invDoc.header.subexpenseType = aSubexpTypes[0].subexpenseType;
                        }
                    }
                },
                updateSubexpTypesForDoc: function(aSubexpTypesInput) {
                    // Update appState.aux.expenseTypesForDocument with valid expense types for the invoice
                    const aSubexpTypes = aSubexpTypesInput.map(oExpense => {
                        return {
                            subexpenseType: oExpense.subexpenseType,
                            key: oExpense.subexpenseType
                        };
                    });
                    this.aux.subexpTypesForDocument.replace(aSubexpTypes);
                },

                //EOI Swami 03.07.2020 expensive type and sub types from 2 different table instead oof single table as requeted by user                

                withdrawInvoice: function(mParameters) {

                    //Call backend action "WITHDRAW" to trigger withdraw invoice submission
                    this.view.processViewBusy = true;
                    return rootStore.doAction({
                        action: "WITHDRAW",
                        subAction: "WITHDRAW",
                        actionParameters: _.assign({}, mParameters)
                    }).then(oAction => {

                        //Check and log error messages
                        rootStore.logActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            //const aAorProj = rootStore.getActionField(oAction.responseData, "GT_AOR_PROJ");
                        }
                        this.view.processViewBusy = false;
                        return oAction;
                    });
                },
                //{CR323
                setAppSection: function(sLinkTo) {
                    
                    if (sLinkTo) {
                        this.view.einvSysApr = false;
                        this.view.insFinVisible = false;
                        if (sLinkTo !== "POWO") {
                            this.updateApproversList();
                            this.view.AAReq = true;
                            this.view.VOReq = true;
                            this.view.insFinVisible = true;
                        } else if (this.invDoc.header.invCategory !== "EINV" && sLinkTo === "POWO") {
                            this.updateApproversList();
                            this.view.VOReq = true;
                            this.view.AAReq = false;
                            this.aux.approvingAuthorities.clear();

                        } else if (this.invDoc.header.invCategory === "EINV" && sLinkTo === "POWO") {
                            this.view.VOReq = false;
                            this.view.AAReq = false;
                            this.view.einvSysApr = true;

                        }
                    }
                },
                sethideInsToFinRemark: function(oEvent) {
                    if (oEvent) {
                        if (oEvent.getParameters().selectedItem) {
                            this.view.insFinVisibleRemark = true;
                        } else {
                            this.invDoc.header.instFinRemark = "";
                            this.view.insFinVisibleRemark = false;
                        }
                    } else {
                        if (this.invDoc.header.instFin) {
                            this.view.insFinVisibleRemark = true;
                        } else {
                            this.view.insFinVisibleRemark = false;
                        }
                    }
                },
                sethideAAInsToFin: function(invCat, invLink, instoFin) {
                    
                    this.view.VOReq = false;
                    this.view.AAReq = false;
                    this.view.einvSysApr = false;
                    this.view.insFinVisible = false;

                    this.view.insFinVisibleRemark = false;

                    //this.updateApproversList();
                    // if(invCat !== "PAYR"){ 
                    // }

                    if (invLink !== "POWO") {
                        this.view.VOReq = true;
                        this.view.AAReq = true;
                        this.view.insFinVisible = true;
                        if (instoFin) {
                            this.view.insFinVisibleRemark = true;
                        }
                    } else if (invCat !== "EINV") {
                        this.view.VOReq = true;
                        this.view.AAReq = false;
                        this.aux.approvingAuthorities.clear();
                    }

                    if (invLink === "POWO") {
                        //this.view.einvSysApr = true;
                        this.invDoc.header.instFin = "";
                        this.invDoc.header.instFinRemark = "";

                        if (invCat === "EINV") {
                            this.view.einvSysApr = true;
                            this.aux.verifyingOfficers.clear();
                        }
                    }
                },
                //}CR323
                
				//{I-CR333
                validateGST: function(taxCode, currGST) {
                //if (taxCode !== "0" && taxCode !== "S" && taxCode !== currGST) {
                    //{added condition based on dpc year
                    var docYear = this.invDoc.header.invRefdate.slice(0,4);
                    if (taxCode !== "0"  && taxCode !== "S" && 
                    ( docYear <=  "2022" && taxCode !== "7" ||
                      docYear === "2023" && taxCode !== "8" ||
                      docYear === "2024" && taxCode !== "9"
                    )
                    //}added condition based on dpc year
                    ) {
                        var msg = "Please check tax code used.";
                        MessageBox.warning(msg, {
                            title: "Do you want to continue?",
                            actions: ["Ok"],
                            styleClass: this.contentDensityClass
                        });
                    }
                },
                //}I-CR333        
                
            }, {
                hideUnhideCNButtons: mobx.action,
                updateLinkedInv: mobx.action,
                addBlankAor: mobx.action,
                addBlankOthers: mobx.action,
                callbackGetUpdatedAttachmentList: mobx.action,
                callbackModelRefresh: mobx.action,
                cancelInvoice: mobx.action,
                initializeDocument: mobx.action,
                loadInvoice: mobx.action,
                parkInvoice: mobx.action,
                parkInvoiceValidate: mobx.action,
                postInvoice: mobx.action,
                refreshAttachmentList: mobx.action,
                removeAor: mobx.action,
                removePo: mobx.action,
                removeOthers: mobx.action,
                requestCancellation: mobx.action,
                requestCancellationInit: mobx.action,
                rerouteInvoice: mobx.action,
                rerouteInvoiceInit: mobx.action,
                resetSearch: mobx.action,
                resetSearchFVOIAO: mobx.action,
                reverseInvoice: mobx.action,
                emailInvoice: mobx.action, //SWAMI
                reverseInvoiceValidate: mobx.action,
                emailInvoiceValidate: mobx.action,
                routeBackInvoice: mobx.action,
                saveInvoice: mobx.action,
                submitInvoice: mobx.action,
                searchInvoice: mobx.action,
                setCreditNotes: mobx.action,

                //swami 08.07.2020 LinkedInv
                setLinkInvoice: mobx.action,
                setLinkedInv: mobx.action,

                setEcc: mobx.action,
                setHeader: mobx.action,
                setInvLines: mobx.action,
                setLinkAor: mobx.action,
                setTrainingUpld: mobx.action, //swami 03.11.2020
                setLinkGr: mobx.action,
                setLinkOthers: mobx.action,
                setLinkPo: mobx.action,
                setSystemMessages: mobx.action,
                toggleAdvancedSearch: mobx.action,
                toggleSearch: mobx.action,
                updateAorLine: mobx.action,
                //updateNALine: mobx.action,
                updateApproversList: mobx.action,
                updateFinList: mobx.action, //CR323

                //updateExpenseTypesForDoc: mobx.action,
                //BOI Swami 03.07.2020 expensive type and sub types from 2 different table instead of single table as requeted by user. commented above
                updateExpTypesForDoc: mobx.action,
                updateSubexpTypesForDoc: mobx.action,
                updateExpTypesForDocDefault: mobx.action,
                //EOI Swami 03.07.2020 expensive type and sub types from 2 different table instead oof single table as requeted by user

                updatePoInformation: mobx.action,
                withdrawInvoice: mobx.action,
                sethideAAInsToFin: mobx.action //I-CR323
            }, {
                name: "AppStore"
            });

            return rootStore.appStore;
        },

        createInvoiceStore: function(rootStore) {
            return mobx.observable({
                invoices: [],

                createInvoice(oInvoice) {
                    /*let oInvoiceObx = mobx.observable({
                        get requestorName() {
                            return rootStore.appStore.userStore.fullnameOf(this.RequestorID);
                        },

                        get actionRequiredBy() {
                            return rootStore.appStore.userStore.fullnameOf(this.InvoiceApprovingOfficer);
                        },

                        get statusText() {
                            return rootStore.appStore.statusStore.textOf(this.Status);
                        },

                        get amountBeforeGstFormatted() {
                            return parseFloat(this.AmountBeforeGst).toFixed(2).replace(
                                /(\d)(?=(\d{3})+\.)/g, "$1,").toString();
                        },

                        get invoiceReferenceDateFormatted() {
                            return moment(this.InvoiceReferenceDate).format("DD.MM.YYYY");
                        },

                        get netAmountFormatted() {
                            return rootStore.amountOutputFormat(this.netAmount);
                        }
                    });
                    mobx.extendObservable(oInvoiceObx, oInvoice);*/
                    //return oInvoiceObx;
                    return oInvoice;
                },

                setInvoices(aInvoices) {
                    if (aInvoices.length < 1) {
                        this.invoices.clear();
                    } else {
                        //this.invoices.replace(aInvoices.map(this.createInvoice)); //swami on 26.06.2020 as moved to CDS
                        this.invoices.replace(aInvoices);
                    }
                }
            }, {
                createInvoice: mobx.action.bound,
                setInvoices: mobx.action.bound
            }, {
                name: "InvoiceStore"
            });
        },

        createStatusStore: function(rootStore) {
            const _statuses = mobxUtils.fromPromise(invCommonService.retrieveStatuses());
            return mobx.observable({
                get statuses() {
                    return _statuses.value;
                },

                textOf(statusId) {
                    const status = _.find(this.statuses, {
                        Status: statusId
                    });
                    if (status) {
                        return status.StatusText;
                    }
                    return statusId;
                }
            }, {}, {
                name: "StatusStore"
            });
        },

        createUserStore: function(rootStore) {
            const _users = mobxUtils.fromPromise(invCommonService.retrievePromptUsers());

            return mobx.observable({
                get users() {
                    return _users.value;
                },

                fullnameOf(userId) {
                    const user = _.find(this.users, ["UserID", userId]);
                    if (user) {
                        return user.FullName;
                    }
                    return userId;
                }
            }, {}, {
                name: "UserStore"
            });
        },

        numberInputFormat: function(amountExternal) {
            if (typeof amountExternal === "string") {
                let amountInternal = parseFloat(amountExternal.replace(/,/g, ""));
                if (_.isNaN(amountInternal)) {
                    return 0;
                }
                return amountInternal;
            }
            return amountExternal;
        },

        amountOutputFormat: function(amount) {
            return parseFloat(amount).toFixed(2).replace(/(\d)(?=(\d{3})+\.)/g, "$1,").toString();
        },

        dateOutputFormat: function(inDate) {
            return moment(inDate).format("DD.MM.YYYY");
        },

        doAction: function(mParameters, bBareRequest = false) {
            debugger
            if (_.startsWith(mParameters.action, "~COMMON~") || bBareRequest) {
                return this.doActionCommon(mParameters);
            }

            return new Promise((resolve, reject) => {
                if (_.isEmpty(this.appStore.invDoc.header)) {
                    reject("Invoice header is blank. Action cannot continue.");
                    return;
                }
                // Initialize Action entity properties
                let oAction = {
                    action: mParameters.action,
                    subAction: mParameters.subAction,
                    requestData: "",
                    responseCode: "",
                    responseMessage: "",
                    responseData: ""
                };

                //{CR323
                if (mParameters.action === "SAVE" || mParameters.action === "SUBMIT") {
                    if (this.appStore.invDoc.header.linkInvoice === "POWO") {
                        this.appStore.invDoc.header.approveAuth = "PROMPT";
                    }
                }
                //}CR323    	

                let aRequestData = [];

                // Header
                aRequestData.push({
                    name: "ZPR_INVOICE",
                    value: JSON.stringify(this.appStore.invDoc.header)
                });

                // Table control: Link to NA
                aRequestData.push({
                    name: "GT_FIO_LINK_NA",
                    value: JSON.stringify(this.appStore.invDoc.linkNa.filter(na => !_.isEmpty(na.accntAssign)))
                });
                

                // Table control: Link to POWO
                aRequestData.push({
                    name: "GT_TC_POWO",
                    value: JSON.stringify(this.appStore.invDoc.linkPo.po.toJS() || [])
                });
                aRequestData.push({
                    name: "GT_TC_GRSE",
                    value: JSON.stringify(this.appStore.invDoc.linkPo.gr.toJS() || [])
                });

                // Table control: Link to AOR
                aRequestData.push({
                    name: "GT_TC_AOR",
                    value: JSON.stringify(this.appStore.invDoc.linkAor.toJS() || [])
                });

                // Training Information
                /*                aRequestData.push({
                                    name: "GT_UTI_FINAL",
                                    value: JSON.stringify(this.appStore.invDoc.trainingInfo.toJS() || [])
                                });*/

                // Training Information
                //special code by swami for date format 03.11.2020
                const copyTRG = this.appStore.invDoc.trainingInfo;
                var pattern = /(\d{2})\.(\d{2})\.(\d{4})/;
                for (var i = 0, l = copyTRG.length; i < l; i++) {
                    if (copyTRG[i].zzedateRx && copyTRG[i].zzsedateRx) {
                        copyTRG[i].zzedate = new Date(copyTRG[i].zzedateRx.replace(pattern, "$3-$2-$1"));
                        copyTRG[i].zzsedate = new Date(copyTRG[i].zzsedateRx.replace(pattern, "$3-$2-$1"));
                    }
                }

                aRequestData.push({
                    name: "GT_UTI_FINAL",
                    value: JSON.stringify(copyTRG.toJS() || [])
                });

                // Credit notes section
                aRequestData.push({
                    name: "GT_FIO_CREDITNOTES",
                    value: JSON.stringify(this.appStore.invDoc.creditNotes.toJS() || [])
                });

                /*                // GET COMMOM VALUES Swami 15.09.2020
                                aRequestData.push({
                                    name: "GT_FIO_COMMON",
                                    value: JSON.stringify(this.appStore.invDoc.creditNotes.toJS() || [])
                                });                */

                // Linked invoice  section Swami 15.07.2020 Link Invoice
                if (this.appStore.invDoc.linkedInv.length > 0) {
                    if (this.appStore.invDoc.linkInvoice.length === 0) {
                        var oInv = {
                            creditNoteNo: this.appStore.invDoc.linkedInv[0].invoiceReference,
                            invoiceReference: this.appStore.invDoc.linkedInv[0].invoiceReference
                        };
                    } else {
                        oInv = {
                            creditNoteNo: this.appStore.invDoc.linkedInv[0].invoiceReference,
                            invoiceReference: this.appStore.invDoc.linkedInv[0].invoiceReference
                        };
                    }
                    this.appStore.invDoc.linkInvoice.clear();
                    this.appStore.invDoc.linkInvoice.push(oInv);
                    aRequestData.push({
                        name: "GT_FIO_LINKINVOICE",
                        value: JSON.stringify(this.appStore.invDoc.linkInvoice.toJS() || [])
                            //value: JSON.stringify(this.appStore.invDoc.linkedInv.toJS() || [])
                    });
                    //this.appStore.invDoc.linkedInv.clear();
                }

                // Multiple Payees
                aRequestData.push({
                    name: "GT_TC_MULTIPAYEE",
                    value: JSON.stringify(this.appStore.invDoc.multiplePayees.toJS() || [])
                });

                // Attachment list (updated) for Save/Submit only, same as in ECC program

                if (mParameters.action === "SAVE" || mParameters.action === "SUBMIT" || mParameters.action ===
                    "REROUTE" || mParameters.action === "PARK_UTY") //MOD006
                {
                    aRequestData.push({
                        name: "GT_FIO_ATTACHMENTS",
                        value: JSON.stringify(this.appStore.callbackGetUpdatedAttachmentList())
                    });
                }

                // Remarks as a parameter
                //BOC Swami 01.07.2020 withdraw issue
                /*
                const aRemarksSplit = this.appStore.invDoc.remarks.match(/.{1,132}/g) || [];
                const remarksTab = aRemarksSplit.map(function(value) {
                    return {
                        tdformat: "*",
                        tdline: value
                    };
                });
				*/
                //EOC Swami 01.07.2020 withdraw issue

                //BOI Swami 01.07.2020 withdraw issue
                var remarksTab;
                var sRemarks = this.appStore.invDoc.remarks;
                if (sRemarks) {
                    const aRemarksSplit = sRemarks.match(/.{1,132}/g) || [];
                    remarksTab = aRemarksSplit.map(function(value) {
                        return {
                            tdformat: "*",
                            tdline: value
                        };
                    });
                }
                //EOI Swami 01.07.2020 withdraw issue

                aRequestData.push({
                    name: "GT_FIO_REMARKS",
                    value: JSON.stringify(remarksTab || [])
                });

                //Remarks as a table of lines of 128 char each
                //BOC Swami 01.07.2020 withdraw issue
                /*                
				const sRemarks = this.appStore.invDoc.remarks;
                const aRemarkLine128 = sRemarks.match(/.{1,128}/g) || [];
                const aRemarkLineTab = aRemarkLine128.map((remarkLine) => {
                    return {
                        line: remarkLine
                    };
                });
                */
                //EOC Swami 01.07.2020 withdraw issue

                //BOI Swami 01.07.2020 withdraw issue
                var aRemarkLineTab;
                sRemarks = this.appStore.invDoc.remarks;
                if (sRemarks) {
                    const aRemarkLine128 = sRemarks.match(/.{1,128}/g) || [];
                    aRemarkLineTab = aRemarkLine128.map((remarkLine) => {
                        return {
                            line: remarkLine
                        };
                    });
                }
                //BOI Swami 01.07.2020 withdraw issue

                aRequestData.push({
                    name: "GT_TABLE_LINE2",
                    value: JSON.stringify(aRemarkLineTab)
                });

                // Other global fields for backend program (always sent regardless of action/subAction)
                const sTrMode = _.get(mParameters, "actionParameters.GV_TR_MODE", "D");
                const sOkCode = _.get(mParameters, "actionParameters.GV_OK_CODE", oAction.action);
                aRequestData.push(...[{
                    name: "GV_INVOICE_NUM",
                    value: JSON.stringify(this.appStore.invDoc.header.invId)
                }, {
                    name: "GV_TR_MODE",
                    value: JSON.stringify(sTrMode)
                }, {
                    name: "GV_OK_CODE",
                    value: JSON.stringify(sOkCode)
                }, {
                    name: "GV_FIO_SUBFUNCTION",
                    value: JSON.stringify(oAction.subAction)
                }, {
                    name: "GV_FIO_WILL_UPDATE_POWO",
                    value: JSON.stringify(true)
                }]);

                // Other action parameters specifically for the action to be executed
                _.forOwn(mParameters.actionParameters, (value, key) => {
                    aRequestData.push({
                        name: key,
                        value: JSON.stringify(value)
                    });
                });

                //{CR323
                // aRequestData.push({
                //     name: "GT_SYSTEM_MSG",
                //     value: JSON.stringify(this.appStore.invDoc.systemMessages.toJS() || [])
                // });
                //}CR323

                // Convert request data to JSON string
                oAction.requestData = JSON.stringify(aRequestData);
                invMaintainService.executeAction(oAction)
                    .then(resolve)
                    .catch(reject);
            });
        },

        doActionCommon: function(mParameters) {
            //Common actions that are not related to a specific document/invoice
            //Or any action that doesn't need any invoice details
            return new Promise((resolve, reject) => {

                // Initialize Action entity properties
                let oAction = {
                    action: mParameters.action,
                    subAction: mParameters.subAction,
                    requestData: "",
                    responseCode: "",
                    responseMessage: "",
                    responseData: ""
                };

                let aRequestData = [{
                    name: "GV_FIO_SUBFUNCTION",
                    value: JSON.stringify(oAction.subAction)
                }];

                // Other action parameters specifically for the action to be executed
                _.forOwn(mParameters.actionParameters, (value, key) => {
                    aRequestData.push({
                        name: key,
                        value: JSON.stringify(value)
                    });
                });

                // Convert request data to JSON string
                oAction.requestData = JSON.stringify(aRequestData);
                invMaintainService.executeAction(oAction)
                    .then(resolve)
                    .catch(reject);
            });
        },

        exchangeRateOutputFormat: function(exRate) {
            return parseFloat(exRate).toFixed(5).replace(/(\d)(?=(\d{3})+\.)/g, "$1,").toString();
        },

        getActionField: function(sResponseData, sFieldName) {

            //const aResponseData = JSON.parse(sResponseData);
            //swami 25.09.2020 replace control character
            const aResponseData = JSON.parse(sResponseData.replace(/[^\x20-\x7E]/gmi, ""));

            const aData = _.chain(aResponseData).find({
                name: sFieldName
            }).get("value").value();
            if (aData) {
                return JSON.parse(aData);
            }
            return undefined;
        },

        logActionResponse: function(oAction) {

            const sAction = oAction.action + "/" + oAction.subAction;
            console.log(`${sAction} response code: `, oAction.responseCode);
            console.log(`${sAction} response message: `, oAction.responseMessage);

            //COMMENTED below 2 statment by swami 25.09.2020 as not required
            //const aResponseData = JSON.parse(oAction.responseData);
            const aResponseData = JSON.parse(oAction.responseData.replace(/[^\x20-\x7E]/gmi, ""));
            console.log(`${sAction} response: `, aResponseData);

            if (oAction.responseCode === "ERROR") {
                const aErrors = this.getActionField(oAction.responseData, "GT_FIO_ACTION_MSG");
                console.log(`${sAction} errors: `, aErrors);
            }
            //CR333
            else {
                if (oAction.action === "GETAALIST" || oAction.action === "LOAD") {
                    const aPostGST = this.getActionField(oAction.responseData, "GT_POSTGST");
                    appStore.invDoc.postGst.replace(aPostGST);
                    appStore.view.submitButtonEnable = true;
                }
            }
            //CR333
        },

        quantityOutputFormat: function(quantity) {
            return parseFloat(quantity).toFixed(3).replace(/(\d)(?=(\d{3})+\.)/g, "$1,").toString();
        },
        
               
    };

    const appStore = RootStore.createAppStore();

    // Reaction: Do an invoice search if any of the search term changes
    /*mobx.reaction(
        () => {
            // let search = {};
            // _.forOwn(appStore.search, (value, key) => {
            //     search[key] = value;
            // });
            // return search;
            let search = _.pick(appStore.search, ["status", "invDateLow", "invDateHigh", "searchTerm", "userId",
                "purchasingGroup", "actionRequiredBy"
            ]);
            search.requestors = appStore.search.requestors.map(req => _.pick(req, ["UserID", "FullName"]));
            return search;
        },
        _.debounce((search) => {

            //added this below code  by swami on 16/05/2020 to fix search issue
            // if (!search.searchTerm && !search.invDateLow && !search.invDateHigh && search.requestors.length === 0 && !
            //     search.purchasingGroup && !search.status && !search.actionRequiredBy
            // ) {
            //     return;
            // }

            var oSearchTerm = sap.ui.getCore().getElementById("__xmlview1--IdSearchField");
            if (!oSearchTerm) {
                //added by swmai on 16/06/2020 for search issue after detail page refresh
                oSearchTerm = sap.ui.getCore().getElementById("__xmlview2--IdSearchField");
            }
            if (oSearchTerm) {
                if (oSearchTerm.getValue() === " ") {
                    oSearchTerm.setValue("");
                }
            }

            search.searchTerm = search.searchTerm.replace(" ", "")

            console.log("Process started with below Parameters");
            console.log("search.searchTerm ", search.searchTerm);
            console.log("search.invDate ", search.invDateLow, search.invDateHigh);
            console.log("search.requestors.length ", search.requestors.length);
            console.log("search.purchasingGroup ", search.purchasingGroup);
            console.log("search.status ", search.status);
            console.log("search.actionRequiredBy ", search.actionRequiredBy);
            //ended this below code  by swami on 16/05/2020 to fix search issue

            //appStore.view.searchIsRunning = true; //Swami removed 03.07.2020 for TOP
            //appStore.view.masterTableBusy = true; //Swami removed 03.07.2020 for TOP
            appStore.view.searchIsRunningforXLS = true;
            appStore.searchInvoice()
                .then(oAction => {
                    let bRetrieveAll = false;
                    //const search = appStore.search; //commented by swami on 30/05 as not required
                    if (!search.searchTerm && !search.invDateLow && !search.invDateHigh && !search.status && !search.purchasingGroup &&
                        !search.actionRequiredBy && _.isEmpty(search.requestors)) {
                        bRetrieveAll = true;
                    }

                    let aInvoiceIds = [];
                    let aCreditNotes = [];
                    if (oAction) {
                        //swami replaced single quate to double on 30/05
                        aInvoiceIds = RootStore.getActionField(oAction.responseData, "INVOICE_IDS");
                        aCreditNotes = RootStore.getActionField(oAction.responseData, "CREDIT_NOTES");
                    }
                    //"search" parameter is added by swami on 16/05/2020 for performance tuning
                    invMaintainService.retrieveInvoices(aInvoiceIds, bRetrieveAll, search)
                        .then(results => {
                            const aInvoices = results.map((obj) => {
                                const oInv = _.omit(obj, ["__metadata"]);
                                //Summarize credit notes if any
                                const totalCreditNoteAmt = _.sumBy(aCreditNotes.filter(cn => cn.linkInvoiceId ===
                                    oInv.InvoiceID), cn => parseFloat(cn.postGstAmt));
                                oInv.netAmount = parseFloat(obj.AmountAfterGst) + totalCreditNoteAmt;

                                return oInv;
                            });
                            //Swami removed 03.07.2020 for TOP
                            //appStore.invoiceStore.setInvoices(_.cloneDeep(aInvoices));
                            //appStore.view.masterTableBusy = false; 
                            //appStore.view.searchIsRunning = false; 

                            appStore.invoiceStore.invoices.replace(aInvoices);
                            //swami 15.07.2020 for exel export
                            
                            //for (var i = 0, l = aInvoices.length; i < l; i++) {
                           //     appStore.invoiceStore.invoices.push(aInvoices[i]);
                           // }
                           // appStore.view.searchIsRunningforXLS = false;
    });

    });
    }, 1000), {
        name: "Invoice Search",
        compareStructural: true
    }); 
    */

    // mobx.reaction(
    //     () => appStore.search.userId,
    //     (sUserId) => {
    //         appStore.selectedRequestors.replace([sUserId]);
    //     },
    //     {delay: 500}
    // );

    mobx.reaction(
        () => {
            return appStore.invDoc.creditNotes.length;
        },
        (cnCount) => {
            if (cnCount > 0) {
                //appStore.view.cnButtonVisible = false;
                //commented by swami on 21.06.2020 as requsted by user Vivien
                //appStore.view.cnButtonVisible = true;
            }
        }, {
            name: "CN Section Visibility",
            delay: 10
        }
    );

    // new Reaction: Update Linked Inv - change invoiceReference by swami
    mobx.reaction(
        () => {
            return appStore.invDoc.linkedInv.map(oInv => _.pick(oInv, ["invoiceReference"]));
        },
        (aInv) => {
            if (appStore.invDoc.header.invType !== "CN") {
                return;
            } else {
                //Swami 24.07.2020 Below 3 buttons should be hidden uponselect Main Invoice from CN screen 
                appStore.hideUnhideCNButtons(aInv[0].invoiceReference, appStore.invDoc.header.status);
            }
            if (_.some(aInv, oInv => !oInv.invoiceReference)) {
                return;
            }
            appStore.updateLinkedInv();
        }, {
            name: "Update Linked Inv",
            compareStructural: true
        }
    );

    mobx.autorun(() => {
            /*
		if (appStore.view.cnButtonVisible && appStore.invDoc.header.invType === "CN") {
            appStore.view.cnButtonVisible = false;
        }*/
            if (appStore.invDoc.header.invType === "CN") {
                appStore.view.txtCNLkInv = "Link Invoice No";

                /* if (appStore.invDoc.linkedInv.invoiceReference) {
                     appStore.view.addLnkInvTab = true;
                 } else {
                     appStore.view.addLnkInvTab = false;
                 }*/
            } else {
                //appStore.view.addLnkInvTab = false;
                appStore.view.txtCNLkInv = "Add Credit Notes";
            }
        },

        {
            name: "CN button visibility"
        });

    // Reaction: Default company code to JTC1 if blank
    mobx.reaction(
        () => appStore.invDoc.header.compCode,
        (sCompanyCode) => {
            if (!sCompanyCode) {
                mobx.set(appStore.invDoc.header, "compCode", "JTC1");
            }
        }, {
            name: "Set default company code"
        });

    // Reaction: collcet common values swami 15.09.2020
    mobx.reaction(
        () => appStore.invDoc.header.commonValue,
        (sCommonValue) => {

            if (!sCommonValue) {
                mobx.set(appStore.invDoc.header, "commonValue", "128");
            }
        }, {
            name: "Set default common value"
        });

    // Reaction: calculate SGD equivalent
    mobx.reaction(
        () => {
            return {
                foreignAmount: parseFloat(appStore.invDoc.header.preGstAmt) || 0,
                exchangeRate: parseFloat(appStore.invDoc.header.exRate) || 1
            };
        },
        (mValue) => {
            mobx.set(appStore.invDoc.header, "sgdEquiv", (mValue.foreignAmount * mValue.exchangeRate));
        }, {
            name: "Compute SGD equivalent"
        }
    );

    // Reaction: retrieve related documents
    mobx.reaction(
        () => {
            return appStore.invDoc.header.invId;
        },
        (invId) => {
            appStore.invDoc.relatedDocuments.clear();
            if (invId) {
                invMaintainService.retrieveRelatedDocuments(invId)
                    .then((data) => {
                        appStore.invDoc.relatedDocuments.replace(JSON.parse(data.results[0].Value));
                    });
            }
        }, {
            name: "Retrieve related documents"
        }
    );

    // Reaction: retrieve workflow log
    mobx.reaction(
        () => appStore.invDoc.header.invId,
        (invId) => {
            appStore.invDoc.workflowHistory.clear();
            if (invId) {

                appStore.view.wfHistoryIndex = 0;
                if (!invId) {
                    return;
                }
                invMaintainService.retrieveWorkFlowHistoryLog(invId)
                    .then((aWorkflowLog) => {
                        if (aWorkflowLog.length < 1) {
                            aWorkflowLog.push({
                                "CssWf": "",
                                "ObjNo": "",
                                "ObjType": "",
                                "State": "Warning",
                                "Wiid": "          1",
                                "Action": appStore.invDoc.header.statusText,
                                "Icon": "sap-icon://lateness",
                                "Agentid": "",
                                "AgentName": "",
                                "AgentDesc": "",
                                "Remark": "",
                                "AgentDept": ""
                            });
                        }
                        appStore.invDoc.workflowHistory.replace(aWorkflowLog.map(wfh => _.omit(wfh, "__metadata")));
                    });
            }
        }, {
            name: "Retrieve work flow history"
        }
    );

    // Reaction: retrieve attachment list
    mobx.reaction(
        () => appStore.invDoc.header.invId,
        (invId) => {
            appStore.invDoc.attachments.clear();
            if (!invId) {
                return;
            }
            appStore.refreshAttachmentList();
            // invMaintainService.retrieveAttachmentList(invId)
            //     .then(aAttachments => {
            //         appStore.invDoc.attachments.replace(aAttachments);
            //     });
        }, {
            name: "Retrieve attachment list"
        }
    );

    // Reaction: Change of link invoice to
    mobx.reaction(
        () => appStore.invDoc.header.linkInvoice,
        (linkInvoice) => {
            if (linkInvoice !== "POWO") {
                appStore.invDoc.linkPo.po.clear();
                appStore.invDoc.linkPo.gr.clear();
                appStore.invDoc.linkPo.summary.clear();
                appStore.invDoc.assignees.clear();
                appStore.invDoc.judgements.clear();
            }
            if (linkInvoice !== "AOR") {
                appStore.invDoc.linkAor.clear();
            }
            if (linkInvoice !== "NA") {
                appStore.invDoc.linkNa.clear();
            }
        }, {
            name: "Change Invoice Link To"
        }
    );

    // Reaction: Auto add 1 blank line of Link to Others/NA
    /*  commented by swami on 28/05/2020 as Vivien feedback do not add auto line in NA link  
    	mobx.reaction(
            () => {
                return {
                    count: appStore.invDoc.linkNa.length,
                    // aAccountAssignments: appStore.invDoc.linkNa.map(na => na.accntAssign),
                    countNonBlankAcAs: appStore.invDoc.linkNa.reduce((sum, na) => {
                        if (na.accntAssign) {
                            return sum += 1;
                        }
                        return sum;
                    }, 0)
                };
            },
            (mParameters) => {
                // const countNonBlankAssignments = mParameters.aAccountAssignments.reduce((sum, aa) => {
                //     if (aa) {
                //         return sum += 1;
                //     }
                //     return sum;
                // }, 0);
                // if (countNonBlankAssignments >= mParameters.count) {
                //     appStore.addBlankOthers();
                // }
                const sLinkInvoice = appStore.invDoc.header.linkInvoice;
                if (!sLinkInvoice || !sLinkInvoice === "NA" || !appStore.view.editMode) {
                    return;
                }
                if (mParameters.countNonBlankAcAs >= mParameters.count) {
                    appStore.addBlankOthers();
                }
            },
            {name: "Auto Add Blank NA", compareStructural: true}
        );*/

    // Reaction: Update approvers list
    mobx.reaction(
        () => {
            return {
                aNaWatchList: appStore.invDoc.linkNa.map(na => {
                    //Swami 04.08.2020 validate againt change of account assignment followed current prompt
                    if (na.accntAssign === "ASSET") {
                        na.glAccount = "";
                        na.costCenter = "";
                        na.realEstate = "";
                    } else if (na.accntAssign === "GLRE") {
                        na.assetNo = "";
                        na.costCenter = "";
                    } else if (na.accntAssign === "GLCC") {
                        na.assetNo = "";
                        na.realEstate = "";
                    }

                    return {
                        accntAssign: na.accntAssign,
                        preGstAmt: na.preGstAmt
                    };
                }),
                aAorWatchList: appStore.invDoc.linkAor.map(aor => {
                    return {
                        accntAssign: aor.accntAssign,
                        //  { I-MOD006 Start of changes CHOUDHURIB 
                        preGstAmt: aor.preGstAmt
                            // End of Changes CHOUDHURIB I-MOD006 }
                    };
                }),
                aPoWatchList: appStore.invDoc.linkPo.gr.map(gr => {
                    return {
                        selcl: gr.selcl
                    };
                }),
                editMode: appStore.view.approversEditable
            };
        },
        (mParameters) => {
            if (!mParameters.editMode) {
                return;
            }
            appStore.updateApproversList(); //D-CR323
            appStore.sethideAAInsToFin(appStore.invDoc.header.invCategory, appStore.invDoc.header.linkInvoice, appStore.invDoc.header
                .instFin); //I-CR323
        }, {
            name: "Update approvers list",
            compareStructural: true,
            delay: 500
        }
    );

    // Reaction: Change of verifying officer
    mobx.reaction(
        () => appStore.invDoc.header.verifyOfcr,
        (sVerifyingOfficer) => {
            appStore.aux.approvingAuthorities.replace(_.filter(appStore.aux.approvingAuthoritiesAll, aa => aa.AAUserID !==
                sVerifyingOfficer));
            if (!sVerifyingOfficer) {
                return;
            }
            if (sVerifyingOfficer === appStore.invDoc.header.approveAuth) {
                appStore.invDoc.header.approveAuth = "";
            }
        }, {
            name: "Change of invDoc.header.verifyOfcr",
            delay: 500
        }
    );

    // Reaction: Change of approving authority
    mobx.reaction(
        () => appStore.invDoc.header.approveAuth,
        (sApprovingAuthority) => {
            appStore.aux.verifyingOfficers.replace(_.filter(appStore.aux.verifyingOfficersAll, vo => vo.VOUserID !==
                sApprovingAuthority));
            if (!sApprovingAuthority) {
                appStore.invDoc.header.approveAuthName = ""; //I-CR323
                return;
            }
            if (sApprovingAuthority === appStore.invDoc.header.verifyOfcr) {
                appStore.invDoc.header.verifyOfcr = "";
            }

            //{CR323
            if (appStore.invDoc.header.approveAuth) {
                const sRequestorId = appStore.invDoc.header.approveAuth;
                const oRequestor = mobx.observable({
                    UserID: sRequestorId,
                    get AAFullName() {
                        return appStore.aux.approvingAuthorities.find(req => req.AAUserID === sRequestorId);
                    }
                });
                //if (oRequestor.AAFullName.AAFullName) {
                if (oRequestor.AAFullName) {
                    appStore.invDoc.header.approveAuthName = oRequestor.AAFullName.AAFullName;
                }
            }
            //}CR323				

        }, {
            name: "Change of invDoc.header.approveAuth",
            delay: 500
        }
    );

    // Reaction: Update AOR line - change real estate
    mobx.reaction(
        () => {
            /*return appStore.invDoc.linkAor.map(oAor => _.pick(oAor, ["banfn", "estate", "land", "building", "reobjectentity",
                "realEstate"*/ ////swami 22.09.2020 not to refresh all fields except banfn
            //new field "fundCategory"
            return appStore.invDoc.linkAor.map(oAor => _.pick(oAor, ["banfn"]));
        },
        (aAor) => {

            if (appStore.invDoc.header.linkInvoice !== "AOR") {
                return;
            }

            //swami 03.10.2020 added additional condition for fixing loop issue with AOR upload excel
            if (_.some(aAor, oAor => !oAor.banfn)) {
                return;
            }

            if (appStore.invDoc.linkAor > 0) {
                if (appStore.invDoc.linkAor[0].banfn === "") {
                    return;
                }
            }
            appStore.updateAorLine();
        }, {
            name: "Update AOR line",
            compareStructural: true
        }
    );

    // Reaction: Add computed fields to invDoc.linkPo.summary object
    mobx.reaction(
        () => {
            return appStore.invDoc.linkPo.summary.map(po => _.pick(po, ["ebeln", "ebelp", "mblnr", "mblpo"]));
        },
        (aDummyObject) => {
            appStore.invDoc.linkPo.summary.forEach((po, index) => {
                const defaultSummary = {
                    get dmbtrRx() {
                        return RootStore.amountOutputFormat(this.dmbtr);
                    },

                    get ebelpRx() {
                        return _.trimStart(this.ebelp, "0");
                    },

                    get erfmgRx() {
                        return RootStore.quantityOutputFormat(this.erfmg);
                    }
                };

                mobx.extendObservable(po, defaultSummary);
            });
            appStore.callbackModelRefresh();
        }, {
            name: "invDoc.linkPo.summary Add computed values",
            compareStructural: true
        }
    );

    // Reaction: Add computed values to Training Information
    mobx.reaction(
        () => {

            return appStore.invDoc.trainingInfo.map(info => _.pick(info, ["zzpernr", "zzcrsid"]));
        },
        (aDummyTrainingObjects) => {

            appStore.invDoc.trainingInfo.forEach(info => {
                if (mobx.has(info, "zzsedateRx")) {
                    // Existing entry; already has computed values.
                    return;
                }
                const defaultTrainingInfo = {
                    get zzsedateRx() {
                        return RootStore.dateOutputFormat(this.zzsedate);
                    },
                    //swami 25.01.2021 course status
                    get zenablestatusRx() {
                        if (info.zzstatus === "Cancelled" || info.zzstatus === "CANCELLED") {
                            return false;
                        } else {
                            return true;
                        }
                    },

                    get zenablepenaltystatusRx() {
                        if (info.zzstatus === "Cancelled" || info.zzstatus === "CANCELLED") {
                            return true;
                        } else {
                            return false;
                        }
                    },

                    get zzedateRx() {
                        return RootStore.dateOutputFormat(this.zzedate);
                    },

                    get zzestcostRx() {
                        return RootStore.amountOutputFormat(this.zzestcost);
                    },

                    get zzactcostRx() {
                        return RootStore.amountOutputFormat(this.zzactcost);
                    },

                    set zzactcostRx(cost) {
                        this.zzactcost = RootStore.numberInputFormat(cost);
                    },

                    get zzsdfRx() {
                        return RootStore.amountOutputFormat(this.zzsdf);
                    },

                    set zzsdfRx(subsidy) {
                        this.zzsdf = RootStore.numberInputFormat(subsidy);
                    },

                    get zzactpenaltyRx() {
                        return RootStore.amountOutputFormat(this.zzactpenalty);
                    },

                    set zzactpenaltyRx(penalty) {
                        this.zzactpenalty = RootStore.numberInputFormat(penalty);
                    }
                };

                mobx.extendObservable(info, defaultTrainingInfo);
            });
            appStore.callbackModelRefresh();
        }, {
            name: "invDoc.trainingInfo Add computed values",
            compareStructural: true,
            delay: 500
        }
    );

    // New Reaction added by Swami 31.03.2021 Covering officer change
    mobx.reaction(
        () => {
            return appStore.invDoc.coveringOfficer.map(info => _.pick(info, ["covOffId"]));
        },
        (aDummyCoveringOfficerObjects) => {
            appStore.invDoc.coveringOfficer.forEach(info => {
                
                if (mobx.has(info, "covFromRx")) {
                    // Existing entry; already has computed values.
                    return;
                }
                const defaultCoveringOfficerInfo = {
                    get covFromRx() {
                        return RootStore.dateOutputFormat(this.covFrom);
                    },
                    get covToRx() {
                        return RootStore.dateOutputFormat(this.covTo);
                    }
                };
                mobx.extendObservable(info, defaultCoveringOfficerInfo);
            });
            appStore.callbackModelRefresh();
        }, {
            name: "invDoc.coveringOfficer Add computed values",
            compareStructural: true,
            delay: 0
        }
    );

    // Reaction: Transform english tax description (if any) to tax code sequence
    mobx.reaction(
        () => {
            return appStore.invDoc.linkNa.map(na => na.taxDescr);
        },
        (aTaxDescr) => {
            appStore.invDoc.linkNa.forEach(na => {
                if (na.taxDescr && na.taxDescr.search(/^[0-9]{4}$/) < 0 && appStore.aux.taxCode.fuse) {
                    const searchResultTax = appStore.aux.taxCode.fuse.search(na.taxDescr);
                    if (searchResultTax) {
                        na.taxDescr = _.get(searchResultTax, "0.Sequence", na.taxDescr);
                        na.taxCode = _.get(searchResultTax, "0.TaxCode", na.taxCode);
                    }
                }
            });
        }, {
            name: "Tax Descr transformation to Sequence",
            compareStructural: true,
            delay: 500
        }
    );

    // Reaction: Update permitted payees swami 26.07.2020 permit payee and added below
    mobx.reaction(
        () =>
        appStore.invDoc.header.vendorId,
        //(appStore.invDoc.header.vendorId , appStore.invDoc.header.permitPayee),
        (sVendorId) => {

            /*            if (!sVendorId) {
                            return;
                        }*/
            if (!sVendorId && !appStore.invDoc.header.permitPayee) {
                return;
            }
            RootStore.doAction({
                action: "PERMITTED_PAYEE_VH",
                subAction: "PERMITTED_PAYEE_VH"
            }).then(oAction => {
                const aPermittedPayees = RootStore.getActionField(oAction.responseData, "GT_FIO_PERMITTED_PAYEE");
                let aPermittedPayeesTransformed = aPermittedPayees.map(payee => {
                    return _.assign({
                        text: _.trimStart(payee.empfk, "0")
                    }, payee);
                });
                // if (aPermittedPayeesTransformed.length > 1) {
                if (appStore.invDoc.header.permitPayee && !_.find(aPermittedPayeesTransformed, ["empfk", appStore.invDoc
                        .header.permitPayee
                    ])) {
                    aPermittedPayeesTransformed.push({
                        text: _.trimStart(appStore.invDoc.header.permitPayee, "0"),
                        empfk: appStore.invDoc.header.permitPayee,
                        name: appStore.ecc.GV_PERMIT_PAYEE_NM
                    });
                }
                aPermittedPayeesTransformed.push({
                    text: "",
                    empfk: "",
                    name: ""
                });
                // }
                appStore.invDoc.permittedPayees.replace(aPermittedPayeesTransformed);
                // // If there's only 1 permitted payee, set it as the payee of invoice
                // if (aPermittedPayeesTransformed.length === 1) {
                //     appStore.invDoc.header.permitPayee = aPermittedPayeesTransformed[0].empfk;
                // }
            });
        }, {
            name: "Update permitted payees"
        }
    );

    //swami 26.07.2020 permit payee
    /*    mobx.reaction(
            () =>
                (appStore.invDoc.header.vendorId , appStore.invDoc.header.permitPayee),
            (aInv) => {
            	
                if (!aInv) {
                    return;
                }
                RootStore.doAction({
                    action: "PERMITTED_PAYEE_VH",
                    subAction: "PERMITTED_PAYEE_VH"
                }).then(oAction => {
                    const aPermittedPayees = RootStore.getActionField(oAction.responseData, "GT_FIO_PERMITTED_PAYEE");
                    let aPermittedPayeesTransformed = aPermittedPayees.map(payee => {
                        return _.assign({
                            text: _.trimStart(payee.empfk, "0")
                        }, payee);
                    });
                    // if (aPermittedPayeesTransformed.length > 1) {
                    if (appStore.invDoc.header.permitPayee && !_.find(aPermittedPayeesTransformed, ["empfk", appStore.invDoc
                            .header.permitPayee
                        ])) {
                        aPermittedPayeesTransformed.push({
                            text: _.trimStart(appStore.invDoc.header.permitPayee, "0"),
                            empfk: appStore.invDoc.header.permitPayee,
                            name: appStore.ecc.GV_PERMIT_PAYEE_NM
                        });
                    }
                    aPermittedPayeesTransformed.push({
                        text: "",
                        empfk: "",
                        name: ""
                    });
                    // }
                    appStore.invDoc.permittedPayees.replace(aPermittedPayeesTransformed);
                    // // If there's only 1 permitted payee, set it as the payee of invoice
                    // if (aPermittedPayeesTransformed.length === 1) {
                    //     appStore.invDoc.header.permitPayee = aPermittedPayeesTransformed[0].empfk;
                    // }
                });

            }, {
                name: "Update permitted payees"
            }
        );*/

    // Reaction: Add computed values to Multiple Payees table
    mobx.reaction(
        () => appStore.invDoc.multiplePayees.map(payee => _.pick(payee, ["lifnr", "postGstAmt"])),
        (aPayees) => {
            appStore.invDoc.multiplePayees.forEach(payee => {
                // Check if it already has the computed values
                if (mobx.has(payee, "lifnrRx")) {
                    return;
                }
                const payeeExtension = {
                    get lifnrRx() {
                        return _.trimStart(this.lifnr, "0");
                    },
                    get lifnrValueState() {
                        if (this.postGstAmt !== 0 && !this.lifnr) {
                            return "Error";
                        }
                        return "None";
                    },
                    get lifnrValueStateText() {
                        if (this.postGstAmt !== 0 && !this.lifnr) {
                            return "Specify Payee ID";
                        }
                        return "";
                    },
                    get postGstAmtRx() {
                        return RootStore.amountOutputFormat(this.postGstAmt);
                    },
                    set postGstAmtRx(amount) {
                        this.postGstAmt = RootStore.numberInputFormat(amount);
                    }
                };
                mobx.extendObservable(payee, payeeExtension);
            });
            appStore.callbackModelRefresh();
        }, {
            name: "Extend invDoc.multiplePayees",
            delay: 500,
            compareStructural: true
        }
    );

    // mobx.reaction(
    //     () => appStore.invDoc.multiplePayees.map(payee => {
    //         return {
    //             amount: payee.postGstAmt
    //         };
    //     }),
    //     (aPayees) => {
    //         appStore.callbackModelRefresh();
    //     },
    //     {compareStructural: true}
    // );

    // Reaction: Extend assignee objects with computed values
    mobx.reaction(
        () => appStore.invDoc.assignees.map(as => _.pick(as, ["contractno", "assigneeId"])),
        (aAssignee) => {
            if (appStore.invDoc.header.linkInvoice !== "POWO") {
                return;
            }
            appStore.invDoc.assignees.forEach(as => {
                if (mobx.has(as, "assigneeAmtPayRx")) {
                    return;
                }
                const assigneeExtension = {
                    get assigneeAmtPayRx() {
                        return RootStore.amountOutputFormat(this.assigneeAmtPay);
                    }
                };
                mobx.extendObservable(as, assigneeExtension);
            });
            appStore.callbackModelRefresh();
        }, {
            name: "Extend invDoc.assignees"
        }
    );

    // Reaction: Extend judgement objects with computed values
    mobx.reaction(
        () => appStore.invDoc.judgements.map(jm => _.pick(jm, ["contractno", "judgementId"])),
        (aJudgements) => {
            if (appStore.invDoc.header.linkInvoice !== "POWO") {
                return;
            }
            appStore.invDoc.judgements.forEach(jm => {
                if (mobx.has(jm, "judgementAmtPayRx")) {
                    return;
                }
                const judgementExtension = {
                    get judgementAmtPayRx() {
                        return RootStore.amountOutputFormat(this.judgementAmtPay);
                    },
                    get effectivedatRx() {
                        return RootStore.dateOutputFormat(this.effectivedat);
                    }
                };
                mobx.extendObservable(jm, judgementExtension);
            });
            appStore.callbackModelRefresh();
        }, {
            name: "Extend invDoc.judgements"
        }
    );

    // Reaction: Update related contracts
    mobx.reaction(
        () => appStore.invDoc.linkPo.gr.map(gr => gr.selcl),

        (aGrSel) => {
            if (!appStore.view.approversEditable) {
                return;
            }
            appStore.refreshInvoice()
                .then(oAction => {
                    if (oAction.responseCode === "OK") {
                        const aAssignee = RootStore.getActionField(oAction.responseData, "GT_ASSIGNEE_1") || [];
                        appStore.invDoc.assignees.replace(aAssignee);

                        const aJudgement = RootStore.getActionField(oAction.responseData, "GT_JUDGEMENT_1") || [];
                        appStore.invDoc.judgements.replace(aJudgement);
                    }
                });
        }, {
            name: "Update related contracts",
            compareStructural: true,
            delay: 500
        }
    );

    return appStore;
});